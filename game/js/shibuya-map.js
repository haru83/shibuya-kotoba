(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  // Warm Ghibli / Spring Japanese Town Palette per Real Shibuya District
  const DISTRICT_PALETTE = {
    scramble:   { wall: '#f6efe4', roof: 0xe6ccb2, accent: 0x38bdf8, accentHex: '#0ea5e9', win: '#8ecae6' },
    shibuya109: { wall: '#ffe5ec', roof: 0xffb3c6, accent: 0xff5c8a, accentHex: '#ff5c8a', win: '#a2d2ff' },
    centergai:  { wall: '#fff3d6', roof: 0xe9c46a, accent: 0x52b788, accentHex: '#40916c', win: '#90e0ef' },
    dogenzaka:  { wall: '#f8e5d8', roof: 0xe09f7d, accent: 0xb5838d, accentHex: '#9d4edd', win: '#cdb4db' },
    station:    { wall: '#f0e2d0', roof: 0xd4a373, accent: 0xe07a5f, accentHex: '#e07a5f', win: '#98c1d9' },
    hikarie:    { wall: '#e8f4f8', roof: 0xa8dadc, accent: 0x457b9d, accentHex: '#0284c7', win: '#72b5d3' },
    markcity:   { wall: '#f7ead9', roof: 0xddb892, accent: 0xf4a261, accentHex: '#e76f51', win: '#8ecae6' },
    seibu:      { wall: '#faedcd', roof: 0xd4a373, accent: 0xe76f51, accentHex: '#f59e0b', win: '#a8dadc' }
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

  function buildSpatialIndex(buildings) {
    grid = new Map();
    for (const b of buildings) {
      const [minX, minZ, maxX, maxZ] = b.bbox;
      const x0 = Math.floor((minX - 2) / CELL_SIZE);
      const x1 = Math.floor((maxX + 2) / CELL_SIZE);
      const z0 = Math.floor((minZ - 2) / CELL_SIZE);
      const z1 = Math.floor((maxZ + 2) / CELL_SIZE);
      for (let gx = x0; gx <= x1; gx++) {
        for (let gz = z0; gz <= z1; gz++) {
          const k = cellKey(gx, gz);
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(b);
        }
      }
    }
  }

  function resolveCollision(nx, nz, radius) {
    const r = radius || 1.1;
    const bound = halfSize - 6;
    let x = Math.max(-bound, Math.min(bound, nx));
    let z = Math.max(-bound, Math.min(bound, nz));

    const gx = Math.floor(x / CELL_SIZE);
    const gz = Math.floor(z / CELL_SIZE);
    const candidates = grid.get(cellKey(gx, gz));
    if (!candidates || !candidates.length) return { x, z };

    for (let pass = 0; pass < 2; pass++) {
      for (const b of candidates) {
        const [minX, minZ, maxX, maxZ] = b.bbox;
        if (x < minX - r || x > maxX + r || z < minZ - r || z > maxZ + r) continue;
        const pts = b.pts;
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
        if (bestPt) {
          if (inside) {
            const dx = bestPt[0] - x, dz = bestPt[1] - z;
            const len = Math.hypot(dx, dz) || 1;
            x = bestPt[0] + (dx / len) * r;
            z = bestPt[1] + (dz / len) * r;
          } else if (bestDist < r) {
            const dx = x - bestPt[0], dz = z - bestPt[1];
            const len = Math.hypot(dx, dz) || 1;
            x = bestPt[0] + (dx / len) * r;
            z = bestPt[1] + (dz / len) * r;
          }
        }
      }
    }
    return { x, z };
  }

  function isPointClear(x, z, margin) {
    const m = margin || 1.2;
    const gx = Math.floor(x / CELL_SIZE);
    const gz = Math.floor(z / CELL_SIZE);
    const candidates = grid.get(cellKey(gx, gz));
    if (!candidates) return true;
    for (const b of candidates) {
      const [minX, minZ, maxX, maxZ] = b.bbox;
      if (x < minX - m || x > maxX + m || z < minZ - m || z > maxZ + m) continue;
      if (pointInPoly(x, z, b.pts)) return false;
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
    if (isGround) {
      g.fillStyle = isNight ? '#1b243f' : '#d8dfc8'; // warm sage-cream sidewalk base
      g.fillRect(0, 0, sizePx, sizePx);

      // Cozy sunlit green grass & park patches around Hachiko Square, Station, Miyashita & plazas
      const parkPatches = [
        [18, 46, 26], [-32, -55, 22], [58, -58, 28], [-82, 46, 22], [95, 22, 24], [0, -82, 24], [-115, -24, 22]
      ];
      for (const [px, pz, pr] of parkPatches) {
        const grad = g.createRadialGradient(toPx(px), toPx(pz), 2, toPx(px), toPx(pz), pr * scale);
        grad.addColorStop(0, isNight ? 'rgba(34, 84, 61, 0.55)' : 'rgba(132, 204, 118, 0.85)');
        grad.addColorStop(0.7, isNight ? 'rgba(34, 84, 61, 0.25)' : 'rgba(163, 220, 140, 0.45)');
        grad.addColorStop(1, 'rgba(132, 204, 118, 0)');
        g.fillStyle = grad;
        g.beginPath();
        g.arc(toPx(px), toPx(pz), pr * scale, 0, Math.PI * 2);
        g.fill();
      }

      // Warm sandstone sidewalk tile texture lines
      g.strokeStyle = isNight ? 'rgba(255,255,255,0.035)' : 'rgba(156, 137, 112, 0.16)';
      g.lineWidth = 1;
      for (let i = 0; i <= sizePx; i += 32) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, sizePx); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(sizePx, i); g.stroke();
      }
    } else {
      // Cozy storybook pastel map base (like A Day Out's circular top-right map!)
      g.fillStyle = '#c9e6a8';
      g.fillRect(0, 0, sizePx, sizePx);
    }

    // 2) MULTI-PASS Real OSM Road Rendering (zero seam cuts at intersections!)
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const validRoads = (osm.roads || []).filter((r) => r.pts && r.pts.length >= 2);
    const traceRoad = (r) => {
      g.beginPath();
      g.moveTo(toPx(r.pts[0][0]), toPx(r.pts[0][1]));
      for (let i = 1; i < r.pts.length; i++) g.lineTo(toPx(r.pts[i][0]), toPx(r.pts[i][1]));
    };

    if (isGround) {
      // Pass 1: ALL warm cream sidewalk borders first (never overlaps asphalt!)
      g.strokeStyle = isNight ? '#283457' : '#f3ead8';
      for (const r of validRoads) {
        traceRoad(r);
        g.lineWidth = Math.max(3.5, (r.w + 3.4) * scale);
        g.stroke();
      }
      // Pass 2: ALL pedestrian / footway cobblestone walkways
      g.strokeStyle = isNight ? '#2e385c' : '#e8dac2';
      for (const r of validRoads) {
        const isWalk = r.t === 'pedestrian' || r.t === 'footway' || r.t === 'living_street';
        if (!isWalk) continue;
        traceRoad(r);
        g.lineWidth = Math.max(2.2, Math.max(r.w, 3.6) * scale);
        g.stroke();
      }
      // Pass 3: ALL main vehicular asphalt surfaces ON TOP (seamless T-junctions & intersections!)
      g.strokeStyle = isNight ? '#151c33' : '#647082';
      for (const r of validRoads) {
        const isWalk = r.t === 'pedestrian' || r.t === 'footway' || r.t === 'living_street';
        if (isWalk) continue;
        traceRoad(r);
        g.lineWidth = Math.max(3.0, Math.max(r.w, 6.2) * scale);
        g.stroke();
      }
      // Pass 4: Dashed yellow centerlines on major avenues
      g.save();
      g.setLineDash([12, 10]);
      g.strokeStyle = isNight ? 'rgba(255, 213, 61, 0.65)' : 'rgba(255, 232, 163, 0.9)';
      for (const r of validRoads) {
        if (r.t !== 'primary' && r.t !== 'secondary' && r.t !== 'tertiary') continue;
        traceRoad(r);
        g.lineWidth = Math.max(1.5, 0.36 * scale);
        g.stroke();
      }
      g.restore();
    } else {
      // Storybook radar & fullmap multi-pass paths
      for (const r of validRoads) {
        const isWalk = r.t === 'pedestrian' || r.t === 'footway' || r.t === 'living_street';
        if (!isWalk) continue;
        traceRoad(r);
        g.strokeStyle = '#fff7e6';
        g.lineWidth = Math.max(2, r.w * scale);
        g.stroke();
      }
      for (const r of validRoads) {
        const isWalk = r.t === 'pedestrian' || r.t === 'footway' || r.t === 'living_street';
        if (isWalk) continue;
        traceRoad(r);
        g.strokeStyle = '#f2e8cf';
        g.lineWidth = Math.max(2.6, r.w * scale);
        g.stroke();
      }
    }

    // 3) Iconic Shibuya Scramble Crossing crosswalks right at (0, 0)
    const cx = toPx(0);
    const cz = toPx(0);
    if (isGround) {
      g.save();
      g.translate(cx, cz);
      // Warm plaza circle base
      g.fillStyle = isNight ? '#1c2440' : '#586475';
      g.beginPath();
      g.arc(0, 0, 15 * scale, 0, Math.PI * 2);
      g.fill();

      g.fillStyle = '#fffdf7';
      const stripeW = 0.72 * scale;
      const stripeL = 3.2 * scale;
      const step = 1.55 * scale;
      for (const ang of [0.35, 1.92, 1.15, -0.42]) {
        g.save();
        g.rotate(ang);
        for (let s = -11 * scale; s <= 11 * scale; s += step) {
          g.fillRect(s, -stripeL / 2, stripeW, stripeL);
        }
        g.restore();
      }
      g.restore();

      // Stepping-stone plaza circle at Hachiko Square!
      const hx = toPx(18), hz = toPx(46);
      g.fillStyle = isNight ? '#2a3356' : '#f4e6cf';
      g.beginPath(); g.arc(hx, hz, 12 * scale, 0, Math.PI * 2); g.fill();
      g.strokeStyle = isNight ? '#ffd53d' : '#e09f7d';
      g.lineWidth = 3;
      g.stroke();
    }

    // 4) Building footprints (soft ambient shadow on ground / pastel roofs on radar)
    for (const b of osm.buildings) {
      if (!b.pts || b.pts.length < 3) continue;
      g.beginPath();
      g.moveTo(toPx(b.pts[0][0]), toPx(b.pts[0][1]));
      for (let i = 1; i < b.pts.length; i++) g.lineTo(toPx(b.pts[i][0]), toPx(b.pts[i][1]));
      g.closePath();
      if (isGround) {
        g.fillStyle = isNight ? 'rgba(6, 10, 22, 0.7)' : 'rgba(62, 74, 86, 0.24)';
        g.fill();
      } else {
        const pal = DISTRICT_PALETTE[b.district] || DISTRICT_PALETTE.scramble;
        g.fillStyle = b.landmark ? '#ff8fab' : '#f5d0a9';
        g.fill();
        g.strokeStyle = b.landmark ? pal.accentHex : '#a47e5c';
        g.lineWidth = b.landmark ? 1.8 : 0.9;
        g.stroke();
      }
    }

    // Scatter cute pink & yellow flower dots on storybook radar!
    if (!isGround) {
      const fCols = ['#ff8fab', '#ffd166', '#ffffff', '#cdb4db'];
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

  function buildWorldFromOsm(worldGroup, osm) {
    osmData = osm;
    halfSize = (osm.meta && osm.meta.halfSizeM) || 175;
    buildSpatialIndex(osm.buildings || []);
    buildingMatPairs = {};
    allBuildingMeshes = [];

    while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);

    // 1) Cozy Sunlit Spring Ground + Cached Night Ground
    const groundDayCanvas = renderMapCanvas(osm, 2048, 'ground_day');
    groundTexDay = new THREE.CanvasTexture(groundDayCanvas);
    groundTexDay.colorSpace = THREE.SRGBColorSpace;
    groundTexDay.anisotropy = 4;

    const groundNightCanvas = renderMapCanvas(osm, 1024, 'ground_night');
    groundTexNight = new THREE.CanvasTexture(groundNightCanvas);
    groundTexNight.colorSpace = THREE.SRGBColorSpace;

    groundMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(halfSize * 2, halfSize * 2),
      new THREE.MeshToonMaterial({ map: groundTexDay, gradientMap: Toon.getToonGradient() })
    );
    groundMesh.rotation.x = -Math.PI / 2;
    worldGroup.add(groundMesh);

    // Storybook radar & fullmap base canvases
    minimapBaseCanvas = renderMapCanvas(osm, 512, 'radar');
    fullMapBaseCanvas = renderMapCanvas(osm, 640, 'fullmap');

    // 2) Extrude 163 Real OSM Buildings with Windowed Japanese Facade Textures + Warm Roofs!
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x4a3f3a, transparent: true, opacity: 0.42 });
    const roofMatCache = {};

    for (const [k, pal] of Object.entries(DISTRICT_PALETTE)) {
      const dayTex = Toon.createBuildingFacadeTexture(pal.wall, pal.accentHex, pal.win, false);
      const nightTex = Toon.createBuildingFacadeTexture('#1e2747', pal.accentHex, '#131a33', true);
      const dayMat = new THREE.MeshToonMaterial({ map: dayTex, gradientMap: Toon.getToonGradient() });
      const nightMat = new THREE.MeshToonMaterial({ map: nightTex, gradientMap: Toon.getToonGradient() });
      roofMatCache[k] = Toon.toonMat(pal.roof);
      buildingMatPairs[k] = { dayMat, nightMat, roofMat: roofMatCache[k], meshes: [] };
    }

    let signCount = 0;
    for (const b of osm.buildings) {
      if (!b.pts || b.pts.length < 3) continue;
      const shape = new THREE.Shape();
      shape.moveTo(b.pts[0][0], -b.pts[0][1]);
      for (let i = 1; i < b.pts.length; i++) shape.lineTo(b.pts[i][0], -b.pts[i][1]);
      shape.closePath();

      // Keep Shibuya buildings cozy & bird's-eye friendly so distant skyline & streets stay visible!
      const h = Math.min(22, Math.max(6.5, b.h * 0.52));
      const geo = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);

      const dKey = DISTRICT_PALETTE[b.district] ? b.district : 'scramble';
      const pair = buildingMatPairs[dKey];
      // Multi-material: group 0 = top/bottom roof cap, group 1 = windowed side walls!
      const mesh = new THREE.Mesh(geo, [pair.roofMat, pair.dayMat]);
      worldGroup.add(mesh);
      pair.meshes.push(mesh);
      allBuildingMeshes.push(mesh);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 35), edgeMat);
      worldGroup.add(edges);

      // Cute cozy parapet trim
      const trimGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.55, bevelEnabled: false });
      trimGeo.rotateX(-Math.PI / 2);
      const trim = new THREE.Mesh(trimGeo, Toon.toonMat(DISTRICT_PALETTE[dKey].accent));
      trim.position.y = h - 0.1;
      worldGroup.add(trim);

      // Warm cozy Japanese storefront signage on famous landmarks!
      if ((b.landmark || (b.name && h >= 14)) && signCount < 18) {
        signCount++;
        const pal = DISTRICT_PALETTE[dKey];
        const label = (b.name || '渋谷').slice(0, 10);
        const signTex = makeCozySignTexture(label, dKey.toUpperCase(), pal.accentHex);
        const w = Math.min(14, Math.max(6.5, (b.bbox[2] - b.bbox[0]) * 0.5));
        const signMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(w, w * 0.42),
          new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
        );
        const ang = Math.atan2(-b.cx, -b.cz);
        const radius = Math.max(b.bbox[2] - b.bbox[0], b.bbox[3] - b.bbox[1]) * 0.54 + 1.2;
        signMesh.position.set(
          b.cx + Math.sin(ang) * radius,
          Math.min(h - 2.2, Math.max(6.2, h * 0.55)),
          b.cz + Math.cos(ang) * radius
        );
        signMesh.rotation.y = ang;
        worldGroup.add(signMesh);
      }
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

    // 4) Opt-In Challenge Gates (Subway Purge & Boss Arena — styled cleanly like Japanese torii/station signs!)
    const purgePos = resolveCollision(38, 56, 3.0);
    const sealGroup = new THREE.Group();
    sealGroup.position.set(purgePos.x, 0, purgePos.z);
    sealGroup.add(Toon.makeContactShadow(2.4, 0.7));
    const sealTex = makeCozySignTexture('渋谷駅 浄化', '1P VOXEL CHALLENGE', '#ff5c8a');
    const sealSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 0.4), new THREE.MeshBasicMaterial({ map: sealTex }));
    Toon.addOutline(sealSlab, 1.05, 0x3b2f2f);
    sealSlab.position.y = 2.6;
    const pPost1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.14, 0.14, 2.8, 8), 0xe07a5f, {}, 1.08);
    pPost1.position.set(-1.6, 1.4, 0);
    const pPost2 = pPost1.clone(); pPost2.position.x = 1.6;
    sealGroup.add(pPost1, pPost2, sealSlab);
    worldGroup.add(sealGroup);

    const bossPos = resolveCollision(0, -34, 3.2);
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

    // 5) Cozy Japanese Wooden Bulletin Board (掲示板) for Scramble Sign Quizzes!
    const signPos = resolveCollision(10, -10, 2.0);
    const boardGroup = new THREE.Group();
    boardGroup.position.set(signPos.x, 0, signPos.z);
    boardGroup.add(Toon.makeContactShadow(1.4, 0.55));
    const bp1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.08, 0.09, 2.2, 7), 0x8d6346, {}, 1.08);
    bp1.position.set(-1.1, 1.1, 0);
    const bp2 = bp1.clone(); bp2.position.x = 1.1;
    const bTex = makeCozySignTexture('渋谷 掲示板', 'DAILY QUIZ BOARD', '#0ea5e9');
    const bPanel = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 0.16), new THREE.MeshBasicMaterial({ map: bTex }));
    Toon.addOutline(bPanel, 1.05, 0x3b2f2f);
    bPanel.position.y = 1.7;
    const bRoof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.85, 0.18, 0.72), 0x7f5539, {}, 1.05);
    bRoof.position.set(0, 2.48, 0);
    boardGroup.add(bp1, bp2, bPanel, bRoof);
    worldGroup.add(boardGroup);

    return { purgePos, bossPos, hachikoPos, signPos };
  }

  function setTimeOfDayVisuals(mode) {
    const isNight = mode === 'night';
    if (groundMesh && groundTexDay && groundTexNight) {
      groundMesh.material.map = isNight ? groundTexNight : groundTexDay;
      groundMesh.material.needsUpdate = true;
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
      g.fillStyle = i % 2 === 0 ? (accentHex || '#ff5c8a') : '#fffdf7';
      g.fillRect(i * 32, 0, 32, 64);
    }
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 54, 256, 10);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  let shopfrontEntries = [];

  function buildShopfronts(worldGroup, shops) {
    shopfrontEntries = [];
    const woodFrameMat = Toon.toonMat(0x7f5539);
    const doorMat = Toon.toonMat(0x9c6644);
    const glassMat = new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0.92 });
    const handleMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    for (const s of shops || []) {
      const g = new THREE.Group();
      g.position.set(s.wx, 0, s.wz);
      g.rotation.y = s.yaw;

      const w = Math.min(7.2, Math.max(5.2, s.wallWidth || 6.0));

      // 1) Ground-floor wooden / cozy storefront backing frame flush against OSM building
      const surround = Toon.makeOutlinedMesh(new THREE.BoxGeometry(w, 4.3, 0.55), 0xfff8eb, {}, 1.03);
      surround.position.set(0, 2.15, 0.15);
      g.add(surround);

      // 2) Left & right warm glowing showcase display windows
      const winW = (w - 2.3) * 0.44;
      if (winW > 0.65) {
        const wL = new THREE.Mesh(new THREE.BoxGeometry(winW, 2.1, 0.12), glassMat);
        wL.position.set(-(1.15 + winW * 0.5), 1.75, 0.45);
        const wR = wL.clone();
        wR.position.x = 1.15 + winW * 0.5;
        const sillL = new THREE.Mesh(new THREE.BoxGeometry(winW + 0.16, 0.18, 0.34), woodFrameMat);
        sillL.position.set(wL.position.x, 0.65, 0.52);
        const sillR = sillL.clone(); sillR.position.x = wR.position.x;
        g.add(wL, wR, sillL, sillR);
      }

      // 3) Center 3D Shop Entrance Door + Brass Handles + Glass Pane
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.95, 2.95, 0.24), woodFrameMat);
      doorFrame.position.set(0, 1.48, 0.42);
      const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.68, 2.72, 0.14), doorMat);
      doorLeaf.position.set(0, 1.38, 0.52);
      const doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.18, 1.35), glassMat);
      doorGlass.position.set(0, 1.85, 0.61);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 6), handleMat);
      handle.position.set(0.56, 1.28, 0.65);
      g.add(doorFrame, doorLeaf, doorGlass, handle);

      // 4) Striped 3D Protruding Awning (차양막) over the storefront!
      const awningTex = makeStripedAwningTexture(s.accentHex);
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.4, 0.24, 1.85),
        new THREE.MeshToonMaterial({ map: awningTex, gradientMap: Toon.getToonGradient() })
      );
      Toon.addOutline(awning, 1.03, 0x3b2f2f);
      awning.position.set(0, 3.62, 1.15);
      awning.rotation.x = 0.28;
      g.add(awning);

      // 5) Crisp Header Shop Signboard above awning + Projecting Vertical Sign (袖看板)
      const signTex = makeCozySignTexture(s.nameJa, `OPEN · ${s.nameKo}`, s.accentHex);
      const headerSign = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.88, 1.25, 0.22),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      Toon.addOutline(headerSign, 1.04, 0x3b2f2f);
      headerSign.position.set(0, 4.72, 0.55);
      g.add(headerSign);

      // Projecting side signboard visible down the street!
      const sideSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 2.2, 1.15),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      Toon.addOutline(sideSign, 1.04, 0x3b2f2f);
      sideSign.position.set(w * 0.5 + 0.1, 4.6, 1.0);
      g.add(sideSign);

      // 6) Cozy Lantern & Potted Shrub flanking the door
      const pot = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.28, 0.2, 0.38, 8), 0xd97757, {}, 1.06);
      pot.position.set(-w * 0.42, 0.19, 0.92);
      const bush = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.42, 1), 0x74c69d, {}, 1.06);
      bush.position.set(-w * 0.42, 0.62, 0.92);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      lantern.scale.set(0.85, 1.25, 0.85);
      lantern.position.set(w * 0.42, 2.85, 0.85);
      g.add(pot, bush, lantern);

      // 7) Glowing Welcome Mat right at doorX, doorZ (tells player "Enter Here!")
      const matColor = new THREE.Color(s.accentHex || '#ffb703');
      const matMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.35),
        new THREE.MeshBasicMaterial({ color: matColor, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
      );
      matMesh.rotation.x = -Math.PI / 2;
      matMesh.position.set(0, 0.07, 1.85);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      const ring = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(0, 0.09, 2.3);
      g.add(matMesh, ring);

      worldGroup.add(g);
      shopfrontEntries.push({ shop: s, group: g, ring, ringMat });
    }

    // Add decorative ground-floor striped awnings to ~22 neighboring OSM buildings for rich Shibuya streetscape!
    if (osmData && osmData.buildings) {
      const decoColors = ['#ff8fab', '#74c69d', '#ffb703', '#38bdf8', '#c084fc', '#e07a5f'];
      let decoCount = 0;
      for (let bi = 0; bi < osmData.buildings.length && decoCount < 22; bi += 5) {
        const b = osmData.buildings[bi];
        if (!b.pts || b.pts.length < 3) continue;
        const a = b.pts[0], c = b.pts[1];
        const dx = c[0] - a[0], dz = c[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 6.5) continue;
        const mx = (a[0] + c[0]) * 0.5, mz = (a[1] + c[1]) * 0.5;
        if ((shops || []).some((s) => Math.hypot(s.wx - mx, s.wz - mz) < 9)) continue;
        let nx = -dz / len, nz = dx / len;
        if (pointInPoly(mx + nx * 1.2, mz + nz * 1.2, b.pts)) { nx = -nx; nz = -nz; }
        if (!isPointClear(mx + nx * 2.2, mz + nz * 2.2, 0.8)) continue;
        const awTex = makeStripedAwningTexture(decoColors[decoCount % decoColors.length]);
        const aw = new THREE.Mesh(
          new THREE.BoxGeometry(Math.min(len - 1.5, 6.2), 0.22, 1.45),
          new THREE.MeshToonMaterial({ map: awTex, gradientMap: Toon.getToonGradient() })
        );
        aw.position.set(mx + nx * 0.85, 3.2, mz + nz * 0.85);
        aw.rotation.y = Math.atan2(nx, nz);
        aw.rotation.x = 0.24;
        worldGroup.add(aw);
        decoCount++;
      }
    }

    return shopfrontEntries;
  }

  window.ShibuyaMap = {
    buildWorldFromOsm,
    buildShopfronts,
    setTimeOfDayVisuals,
    resolveCollision,
    isPointClear,
    getHalfSize: () => halfSize,
    getOsm: () => osmData,
    getBuildingMeshes: () => allBuildingMeshes,
    getShopfronts: () => shopfrontEntries,
    getMinimapBase: () => minimapBaseCanvas,
    getFullMapBase: () => fullMapBaseCanvas
  };
})();
