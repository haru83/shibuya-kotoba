(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const DISTRICT_PALETTE = {
    scramble:   { body: 0x1b2547, accent: 0x00f0ff, hex: '#00f0ff' },
    shibuya109: { body: 0x262152, accent: 0xff2a7a, hex: '#ff2a7a' },
    centergai:  { body: 0x1a2645, accent: 0x47ff9c, hex: '#47ff9c' },
    dogenzaka:  { body: 0x281f47, accent: 0xc084fc, hex: '#c084fc' },
    station:    { body: 0x22294a, accent: 0xff4d6d, hex: '#ff4d6d' },
    hikarie:    { body: 0x17284a, accent: 0x38e8ff, hex: '#38e8ff' },
    markcity:   { body: 0x1d294d, accent: 0xf59e0b, hex: '#f59e0b' },
    seibu:      { body: 0x242347, accent: 0xff9f43, hex: '#ff9f43' }
  };

  const CELL_SIZE = 24;
  let osmData = null;
  let grid = new Map();
  let halfSize = 175;
  let minimapBaseCanvas = null;
  let fullMapBaseCanvas = null;

  function cellKey(cx, cz) {
    return `${cx},${cz}`;
  }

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
          if (d < bestDist) {
            bestDist = d;
            bestPt = cp;
          }
        }

        if (bestPt) {
          if (inside) {
            const dx = bestPt[0] - x;
            const dz = bestPt[1] - z;
            const len = Math.hypot(dx, dz) || 1;
            x = bestPt[0] + (dx / len) * r;
            z = bestPt[1] + (dz / len) * r;
          } else if (bestDist < r) {
            const dx = x - bestPt[0];
            const dz = z - bestPt[1];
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

    // Sidewalk / city base
    g.fillStyle = mode === 'ground' ? '#242e52' : '#0b1126';
    g.fillRect(0, 0, sizePx, sizePx);

    // Subtle city grid
    if (mode === 'ground') {
      g.strokeStyle = 'rgba(255,255,255,0.035)';
      g.lineWidth = 1;
      for (let i = 0; i <= sizePx; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, sizePx); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(sizePx, i); g.stroke();
      }
    }

    // Draw real OSM roads (curbs first, then asphalt)
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const r of osm.roads) {
      if (!r.pts || r.pts.length < 2) continue;
      g.beginPath();
      g.moveTo(toPx(r.pts[0][0]), toPx(r.pts[0][1]));
      for (let i = 1; i < r.pts.length; i++) g.lineTo(toPx(r.pts[i][0]), toPx(r.pts[i][1]));

      if (mode === 'ground') {
        g.strokeStyle = '#0d1328';
        g.lineWidth = Math.max(2, (r.w + 1.8) * scale);
        g.stroke();
      }
      g.strokeStyle = (r.t === 'primary' || r.t === 'secondary')
        ? (mode === 'ground' ? '#161d34' : '#243463')
        : (r.t === 'pedestrian' || r.t === 'footway')
          ? (mode === 'ground' ? '#2c3761' : '#1d2b52')
          : (mode === 'ground' ? '#1a223d' : '#1f2d56');
      g.lineWidth = Math.max(1.5, r.w * scale);
      g.stroke();

      // Road centerlines on major avenues
      if (mode === 'ground' && (r.t === 'primary' || r.t === 'secondary')) {
        g.save();
        g.setLineDash([12, 10]);
        g.strokeStyle = 'rgba(255, 213, 61, 0.55)';
        g.lineWidth = Math.max(1.5, 0.35 * scale);
        g.stroke();
        g.restore();
      }
    }

    // Iconic Shibuya Scramble Crossing stripes right at (0, 0)!
    const cx = toPx(0);
    const cz = toPx(0);
    if (mode === 'ground') {
      const glow = g.createRadialGradient(cx, cz, 4, cx, cz, 45 * scale);
      glow.addColorStop(0, 'rgba(0, 240, 255, 0.22)');
      glow.addColorStop(0.6, 'rgba(255, 42, 122, 0.14)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = glow;
      g.beginPath();
      g.arc(cx, cz, 45 * scale, 0, Math.PI * 2);
      g.fill();

      g.save();
      g.translate(cx, cz);
      g.fillStyle = '#e8f1ff';
      const stripeW = 0.7 * scale;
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
    }

    // Building footprint pads
    for (const b of osm.buildings) {
      if (!b.pts || b.pts.length < 3) continue;
      g.beginPath();
      g.moveTo(toPx(b.pts[0][0]), toPx(b.pts[0][1]));
      for (let i = 1; i < b.pts.length; i++) g.lineTo(toPx(b.pts[i][0]), toPx(b.pts[i][1]));
      g.closePath();
      if (mode === 'ground') {
        g.fillStyle = '#0c1122';
        g.fill();
        g.strokeStyle = 'rgba(0, 240, 255, 0.25)';
        g.lineWidth = 1.2;
        g.stroke();
      } else {
        const pal = DISTRICT_PALETTE[b.district] || DISTRICT_PALETTE.scramble;
        g.fillStyle = b.landmark ? 'rgba(255, 42, 122, 0.36)' : 'rgba(51, 68, 117, 0.72)';
        g.fill();
        g.strokeStyle = b.landmark ? pal.hex : 'rgba(0, 240, 255, 0.28)';
        g.lineWidth = b.landmark ? 1.5 : 0.7;
        g.stroke();
      }
    }

    // District & landmark labels on radar/fullmap
    if (mode === 'fullmap') {
      g.font = '900 11px sans-serif';
      g.textAlign = 'center';
      for (const lm of osm.landmarks || []) {
        const lx = toPx(lm.x);
        const lz = toPx(lm.z);
        g.fillStyle = 'rgba(7,10,20,0.75)';
        g.fillRect(lx - 42, lz - 9, 84, 16);
        g.fillStyle = lm.color || '#00f0ff';
        g.fillText(lm.name.slice(0, 10), lx, lz + 3);
      }
    }

    return c;
  }

  function buildWorldFromOsm(worldGroup, osm) {
    osmData = osm;
    halfSize = (osm.meta && osm.meta.halfSizeM) || 175;
    buildSpatialIndex(osm.buildings || []);

    // Clear previous world geometry
    while (worldGroup.children.length > 0) worldGroup.remove(worldGroup.children[0]);

    // 1) Real OSM Ground Plane
    const groundCanvas = renderMapCanvas(osm, 2048, 'ground');
    const groundTex = new THREE.CanvasTexture(groundCanvas);
    groundTex.colorSpace = THREE.SRGBColorSpace;
    groundTex.anisotropy = 4;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(halfSize * 2, halfSize * 2),
      new THREE.MeshToonMaterial({ map: groundTex, gradientMap: Toon.getToonGradient() })
    );
    ground.rotation.x = -Math.PI / 2;
    worldGroup.add(ground);

    // Cache radar & fullmap base canvases
    minimapBaseCanvas = renderMapCanvas(osm, 512, 'radar');
    fullMapBaseCanvas = renderMapCanvas(osm, 640, 'fullmap');

    // 2) Extrude Real OSM Buildings with Shared District Materials & Crisp Ink Outlines
    const matCache = {};
    const accentMatCache = {};
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x070a14 });

    for (const [k, pal] of Object.entries(DISTRICT_PALETTE)) {
      matCache[k] = Toon.toonMat(pal.body);
      accentMatCache[k] = new THREE.MeshBasicMaterial({ color: pal.accent });
    }

    let signCount = 0;
    for (const b of osm.buildings) {
      if (!b.pts || b.pts.length < 3) continue;
      const shape = new THREE.Shape();
      // ExtrudeGeometry extrudes along +Z, then we rotate X by -PI/2, so shape (x, -z) maps to world (x, y, z)
      shape.moveTo(b.pts[0][0], -b.pts[0][1]);
      for (let i = 1; i < b.pts.length; i++) shape.lineTo(b.pts[i][0], -b.pts[i][1]);
      shape.closePath();

      const geo = new THREE.ExtrudeGeometry(shape, { depth: b.h, bevelEnabled: false });
      geo.rotateX(-Math.PI / 2);

      const dKey = DISTRICT_PALETTE[b.district] ? b.district : 'scramble';
      const mesh = new THREE.Mesh(geo, matCache[dKey]);
      worldGroup.add(mesh);

      // Ink cartoon outline edges (sharp & super cheap!)
      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 32), edgeMat);
      worldGroup.add(edges);

      // Neon rooftop trim ring on taller/landmark buildings
      if (b.h >= 16 || b.landmark) {
        const trimGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.45, bevelEnabled: false });
        trimGeo.rotateX(-Math.PI / 2);
        const trim = new THREE.Mesh(trimGeo, accentMatCache[dKey]);
        trim.position.y = b.h - 0.35;
        worldGroup.add(trim);
      }

      // Mount glowing Japanese neon signage on real named OSM landmarks!
      if ((b.landmark || (b.name && b.h >= 20)) && signCount < 18) {
        signCount++;
        const pal = DISTRICT_PALETTE[dKey];
        const label = (b.name || '渋谷').slice(0, 10);
        const signTex = Toon.makeBillboardTexture(label, dKey.toUpperCase(), pal.hex, '#0b1126');
        const w = Math.min(16, Math.max(7, (b.bbox[2] - b.bbox[0]) * 0.55));
        const signMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(w, w * 0.46),
          new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
        );
        // Place facing toward Scramble Crossing (0, 0)
        const ang = Math.atan2(-b.cx, -b.cz);
        const radius = Math.min(b.bbox[2] - b.bbox[0], b.bbox[3] - b.bbox[1]) * 0.52 + 0.6;
        signMesh.position.set(
          b.cx + Math.sin(ang) * radius,
          Math.min(b.h - 2.5, Math.max(7.5, b.h * 0.6)),
          b.cz + Math.cos(ang) * radius
        );
        signMesh.rotation.y = ang;
        worldGroup.add(signMesh);
      }
    }

    // 3) Iconic Hachiko Statue Pedestal (Hachiko Square!)
    const hachikoPos = resolveCollision(18, 46, 2.2);
    const hachiGroup = new THREE.Group();
    hachiGroup.position.set(hachikoPos.x, 0, hachikoPos.z);
    const ped = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 1.4, 2.6), 0x334155, {}, 1.06);
    ped.position.y = 0.7;
    hachiGroup.add(ped);
    const dogBody = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.9, 1.05, 1.3), 0xd97706, { emissive: 0x78350f, emissiveIntensity: 0.3 }, 1.08);
    dogBody.position.y = 1.95;
    hachiGroup.add(dogBody);
    const dogHead = Toon.makeOutlinedMesh(new THREE.SphereGeometry(0.42, 10, 8), 0xf59e0b, {}, 1.08);
    dogHead.position.set(0, 2.65, 0.45);
    hachiGroup.add(dogHead);
    const hSignTex = Toon.makeBillboardTexture('ハチ公', 'HACHIKO STATUE', '#ffd53d', '#1b1429');
    const hSign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.5), new THREE.MeshBasicMaterial({ map: hSignTex, side: THREE.DoubleSide }));
    hSign.position.set(0, 4.1, 0);
    hachiGroup.add(hSign);
    worldGroup.add(hachiGroup);

    // 4) Optional Combat & Purge Gates (Peaceful by default — opt-in!)
    const purgePos = resolveCollision(38, 56, 3.0);
    const sealGroup = new THREE.Group();
    sealGroup.position.set(purgePos.x, 0, purgePos.z);
    const sealTex = Toon.makeBillboardTexture('閉 浄化', '1P VOXEL PURGE', '#ff2a7a', '#21091b');
    const sealSlab = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.2, 0.5), new THREE.MeshBasicMaterial({ map: sealTex }));
    Toon.addOutline(sealSlab, 1.06, 0x070a14);
    sealSlab.position.y = 2.4;
    sealGroup.add(sealSlab);
    worldGroup.add(sealGroup);

    const bossPos = resolveCollision(0, -34, 3.2);
    const bossGate = new THREE.Group();
    bossGate.position.set(bossPos.x, 0, bossPos.z);
    const gateArch = Toon.makeOutlinedMesh(new THREE.TorusGeometry(3.2, 0.34, 10, 24, Math.PI), 0xff2a7a, { emissive: 0xff2a7a, emissiveIntensity: 0.75 }, 1.08);
    gateArch.position.y = 0.2;
    bossGate.add(gateArch);
    const gateCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.8, 20),
      new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    gateCore.position.y = 1.8;
    bossGate.add(gateCore);
    worldGroup.add(bossGate);

    // 5) Floating Neon City Particles across Shibuya
    const pCount = 160;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 280;
      pPos[i * 3 + 1] = 2 + Math.random() * 28;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 280;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    worldGroup.add(new THREE.Points(pGeo, new THREE.PointsMaterial({ color: 0x00f0ff, size: 0.45, transparent: true, opacity: 0.6 })));

    return {
      purgePos,
      bossPos,
      hachikoPos
    };
  }

  window.ShibuyaMap = {
    buildWorldFromOsm,
    resolveCollision,
    isPointClear,
    getHalfSize: () => halfSize,
    getOsm: () => osmData,
    getMinimapBase: () => minimapBaseCanvas,
    getFullMapBase: () => fullMapBaseCanvas
  };
})();
