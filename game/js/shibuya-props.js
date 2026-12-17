(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let propGroup = null;
  let clouds = [];
  let vehicles = [];
  let petalsPoints = null;
  let lampGlowMats = [];
  let lampPoolMats = [];
  let cachedVendTex = null;
  let cachedLampPoolTex = null;
  let cachedPetalTex = null;

  function getLampPoolTexture() {
    if (cachedLampPoolTex) return cachedLampPoolTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    grad.addColorStop(0.0, 'rgba(255, 232, 145, 0.92)');
    grad.addColorStop(0.35, 'rgba(255, 214, 102, 0.48)');
    grad.addColorStop(0.7, 'rgba(255, 196, 86, 0.14)');
    grad.addColorStop(1.0, 'rgba(255, 196, 86, 0.0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 128, 128);
    cachedLampPoolTex = new THREE.CanvasTexture(c);
    cachedLampPoolTex.colorSpace = THREE.SRGBColorSpace;
    return cachedLampPoolTex;
  }

  function getPetalSpriteTexture() {
    if (cachedPetalTex) return cachedPetalTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 26);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.65, 'rgba(255, 224, 236, 0.85)');
    grad.addColorStop(1.0, 'rgba(255, 200, 220, 0.0)');
    g.fillStyle = grad;
    g.beginPath();
    g.ellipse(32, 32, 22, 14, 0.4, 0, Math.PI * 2);
    g.fill();
    cachedPetalTex = new THREE.CanvasTexture(c);
    cachedPetalTex.colorSpace = THREE.SRGBColorSpace;
    return cachedPetalTex;
  }

  function getVendingTexture() {
    if (cachedVendTex) return cachedVendTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 160;
    const g = c.getContext('2d');
    g.fillStyle = '#f8fafc';
    g.fillRect(0, 0, 128, 160);
    // 3 shelves of colorful Japanese drinks (tea, coffee, soda, cola, water!)
    const rowCols = [
      ['#22c55e', '#22c55e', '#38bdf8', '#38bdf8', '#f59e0b', '#ef4444'],
      ['#ef4444', '#f59e0b', '#fbbf24', '#38bdf8', '#0284c7', '#22c55e'],
      ['#78350f', '#92400e', '#ec4899', '#a855f7', '#38bdf8', '#ef4444']
    ];
    for (let r = 0; r < 3; r++) {
      const y = 12 + r * 48;
      g.fillStyle = '#e2e8f0';
      g.fillRect(6, y + 32, 116, 10);
      for (let col = 0; col < 6; col++) {
        g.fillStyle = rowCols[r][col];
        g.fillRect(10 + col * 18, y + 4, 13, 27);
        g.fillStyle = 'rgba(255,255,255,0.45)';
        g.fillRect(12 + col * 18, y + 7, 4, 18);
        // Price button (blue=cold, red=hot)
        g.fillStyle = (r === 2 && col < 2) ? '#ef4444' : '#0284c7';
        g.fillRect(11 + col * 18, y + 35, 11, 5);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    cachedVendTex = tex;
    return tex;
  }

  // Shared geometries for ultra-fast mobile rendering
  const GEO = {
    trunk: new THREE.CylinderGeometry(0.18, 0.28, 2.3, 7),
    puffLg: new THREE.DodecahedronGeometry(1.45, 1),
    puffMd: new THREE.DodecahedronGeometry(1.05, 1),
    puffSm: new THREE.DodecahedronGeometry(0.75, 1),
    flowerStem: new THREE.CylinderGeometry(0.05, 0.06, 0.35, 5),
    flowerHead: new THREE.SphereGeometry(0.16, 6, 5),
    bush: new THREE.DodecahedronGeometry(0.55, 1),
    lampPole: new THREE.CylinderGeometry(0.07, 0.1, 4.4, 7),
    lampGlobe: new THREE.SphereGeometry(0.28, 8, 8),
    postBody: new THREE.BoxGeometry(0.55, 1.3, 0.45),
    postCap: new THREE.BoxGeometry(0.64, 0.16, 0.54),
    benchSeat: new THREE.BoxGeometry(1.9, 0.12, 0.58),
    benchBack: new THREE.BoxGeometry(1.9, 0.45, 0.1),
    benchLeg: new THREE.BoxGeometry(0.1, 0.45, 0.48),
    vendBody: new THREE.BoxGeometry(1.15, 2.1, 0.78),
    vendGlass: new THREE.PlaneGeometry(0.88, 1.05)
  };

  const MAT = {
    trunk: Toon.toonMat(0x8d6346),
    sakura1: Toon.toonMat(0xffb7c5),
    sakura2: Toon.toonMat(0xffd6e0),
    sakura3: Toon.toonMat(0xff8fab),
    leaf1: Toon.toonMat(0x74c69d),
    leaf2: Toon.toonMat(0x95d5b2),
    leaf3: Toon.toonMat(0x52b788),
    wood: Toon.toonMat(0xb07d52),
    iron: Toon.toonMat(0x475569),
    postRed: Toon.toonMat(0xe63946),
    white: Toon.toonMat(0xfffdf7),
    cloud: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
    flowers: [0xff8fab, 0xffd166, 0xffffff, 0xc8b6ff, 0x90e0ef].map((c) => Toon.toonMat(c))
  };

  function makeTree(x, z, isSakura, scale) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const s = scale || 1.0;
    g.scale.setScalar(s);
    g.add(Toon.makeContactShadow(1.75, 0.65));

    const trunk = new THREE.Mesh(GEO.trunk, MAT.trunk);
    trunk.position.y = 1.15;
    g.add(trunk);

    const m1 = isSakura ? MAT.sakura1 : MAT.leaf1;
    const m2 = isSakura ? MAT.sakura2 : MAT.leaf2;
    const m3 = isSakura ? MAT.sakura3 : MAT.leaf3;

    const p1 = new THREE.Mesh(GEO.puffLg, m1);
    p1.position.set(0, 2.95, 0);
    const p2 = new THREE.Mesh(GEO.puffMd, m2);
    p2.position.set(0.85, 2.55, 0.45);
    const p3 = new THREE.Mesh(GEO.puffMd, m3);
    p3.position.set(-0.82, 2.6, -0.35);
    const p4 = new THREE.Mesh(GEO.puffSm, m2);
    p4.position.set(0.1, 3.85, -0.2);
    g.add(p1, p2, p3, p4);
    return g;
  }

  function makeFlowerCluster(x, z, seed) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const bush = new THREE.Mesh(GEO.bush, seed % 2 === 0 ? MAT.leaf1 : MAT.leaf2);
    bush.position.y = 0.25;
    bush.scale.set(1.3, 0.65, 1.2);
    g.add(bush);
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + seed;
      const fl = new THREE.Mesh(GEO.flowerHead, MAT.flowers[(seed + i) % MAT.flowers.length]);
      fl.position.set(Math.cos(ang) * 0.45, 0.42 + (i % 2) * 0.08, Math.sin(ang) * 0.45);
      g.add(fl);
    }
    return g;
  }

  function makePostbox(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.55, 0.65));
    const body = new THREE.Mesh(GEO.postBody, MAT.postRed);
    Toon.addOutline(body, 1.07, 0x3b2f2f);
    body.position.y = 0.72;
    const cap = new THREE.Mesh(GEO.postCap, MAT.postRed);
    cap.position.y = 1.42;
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.04), MAT.white);
    slot.position.set(0, 1.15, 0.24);
    g.add(body, cap, slot);
    return g;
  }

  function makeStreetLamp(x, z) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(Toon.makeContactShadow(0.55, 0.5));
    const pole = new THREE.Mesh(GEO.lampPole, MAT.iron);
    pole.position.y = 2.2;
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    lampGlowMats.push(glowMat);
    const globe = new THREE.Mesh(GEO.lampGlobe, glowMat);
    globe.position.y = 4.45;
    // Soft radial-alpha glowing light pool on night pavement (feathers smoothly to 0 alpha at perimeter!)
    const poolMat = new THREE.MeshBasicMaterial({
      map: getLampPoolTexture(),
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    lampPoolMats.push(poolMat);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 10.5), poolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.07;
    g.add(pole, globe, pool);
    return g;
  }

  function makeCozyVendingMachine(x, z, yaw, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.85, 0.65));
    const body = new THREE.Mesh(GEO.vendBody, Toon.toonMat(colorHex || 0xff6b6b));
    Toon.addOutline(body, 1.05, 0x3b2f2f);
    body.position.y = 1.05;
    const glass = new THREE.Mesh(GEO.vendGlass, new THREE.MeshBasicMaterial({ map: getVendingTexture() }));
    glass.position.set(0, 1.32, 0.405);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.05), MAT.iron);
    slot.position.set(0, 0.42, 0.405);
    g.add(body, glass, slot);
    return g;
  }

  function makeParkBench(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.1, 0.55));
    const seat = new THREE.Mesh(GEO.benchSeat, MAT.wood);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(GEO.benchBack, MAT.wood);
    back.position.set(0, 0.78, -0.24);
    const l1 = new THREE.Mesh(GEO.benchLeg, MAT.iron);
    l1.position.set(-0.75, 0.24, 0);
    const l2 = l1.clone(); l2.position.x = 0.75;
    g.add(seat, back, l1, l2);
    return g;
  }

  function makeMiniVehicle(style) {
    const g = new THREE.Group();
    g.add(Toon.makeContactShadow(style === 'bus' ? 2.4 : 1.65, 0.65));
    const isBus = style === 'bus';
    const colors = { bus: 0x74c69d, taxi: 0xffd166, van: 0x90e0ef, pink: 0xffb7c5 };
    const bodyMat = Toon.toonMat(colors[style] || 0xffd166);

    const len = isBus ? 4.8 : 3.0;
    const wid = isBus ? 1.85 : 1.55;
    const h = isBus ? 1.95 : 1.05;

    const lower = new THREE.Mesh(new THREE.BoxGeometry(wid, h, len), bodyMat);
    Toon.addOutline(lower, 1.04, 0x3b2f2f);
    lower.position.y = 0.35 + h / 2;
    g.add(lower);

    if (!isBus) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(wid * 0.86, 0.75, len * 0.54), MAT.white);
      Toon.addOutline(cabin, 1.05, 0x3b2f2f);
      cabin.position.set(0, 1.65, -0.1);
      g.add(cabin);
      if (style === 'taxi') {
        const sign = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, 0.24), Toon.toonMat(0xff5c8a));
        sign.position.set(0, 2.1, 0.1);
        g.add(sign);
      }
    } else {
      const winBand = new THREE.Mesh(new THREE.BoxGeometry(wid + 0.05, 0.62, len * 0.84), Toon.toonMat(0x8ecae6));
      winBand.position.set(0, 1.68, 0.1);
      g.add(winBand);
    }

    // Headlights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), hlMat);
    hl1.position.set(-wid * 0.32, 0.75, len / 2 + 0.02);
    const hl2 = hl1.clone(); hl2.position.x = wid * 0.32;
    g.add(hl1, hl2);

    // 4 Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
    wheelGeo.rotateZ(Math.PI / 2);
    const wheelOffsets = [[-wid * 0.48, 0.32, len * 0.3], [wid * 0.48, 0.32, len * 0.3], [-wid * 0.48, 0.32, -len * 0.3], [wid * 0.48, 0.32, -len * 0.3]];
    wheelOffsets.forEach(([wx, wy, wz]) => {
      const wh = new THREE.Mesh(wheelGeo, MAT.iron);
      wh.position.set(wx, wy, wz);
      g.add(wh);
    });

    return g;
  }

  function makeCloud(x, y, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(scale || 1);
    const offsets = [[0, 0, 0, 4.2], [3.6, -0.5, 0.8, 3.1], [-3.4, -0.4, -0.6, 3.0], [1.4, 1.4, -0.3, 2.7]];
    for (const [ox, oy, oz, r] of offsets) {
      const m = new THREE.Mesh(GEO.puffMd, MAT.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(r / 1.05);
      g.add(m);
    }
    return g;
  }

  function populate(worldGroup, osm, npcs) {
    if (propGroup && propGroup.parent) propGroup.parent.remove(propGroup);
    propGroup = new THREE.Group();
    worldGroup.add(propGroup);
    clouds = [];
    vehicles = [];
    lampGlowMats = [];
    lampPoolMats = [];

    const mapApi = window.ShibuyaMap;
    const occupied = (npcs || []).map((n) => [n.x, n.z]);
    // Reserve all 15 shopfront plazas so no street lamp / tree / vending machine blocks a shop sign or door!
    const dbShops = (window.KotobaStudy && window.KotobaStudy.db && window.KotobaStudy.db.shops) || [];
    for (const s of dbShops) {
      occupied.push([s.wx, s.wz], [s.doorX, s.doorZ], [s.doorX + Math.sin(s.yaw) * 3.0, s.doorZ + Math.cos(s.yaw) * 3.0]);
    }
    // Keep Scramble Crossing center (0, 0) open for pedestrians!
    occupied.push([0, 0], [0, 6], [18, 46], [38, 56], [0, -34]);

    function canPlace(x, z, minClear) {
      if (Math.abs(x) > 158 || Math.abs(z) > 158) return false;
      if (mapApi && !mapApi.isPointClear(x, z, 2.0)) return false;
      for (const [ox, oz] of occupied) {
        if (Math.hypot(x - ox, z - oz) < minClear) return false;
      }
      return true;
    }

    // 1) Place ~72 Sakura & Green Street Trees along real OSM sidewalks & plazas
    let treeCount = 0;
    const roadList = osm.roads || [];
    for (let ri = 0; ri < roadList.length && treeCount < 72; ri++) {
      const r = roadList[ri];
      if (!r.pts || r.pts.length < 2) continue;
      for (let pi = 0; pi < r.pts.length - 1 && treeCount < 72; pi += 2) {
        const a = r.pts[pi], b = r.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 3) continue;
        // Offset onto sidewalk beside the road!
        const nx = -dz / len, nz = dx / len;
        const side = (ri + pi) % 2 === 0 ? 1 : -1;
        const offset = (r.w * 0.5) + 2.2;
        const tx = (a[0] + b[0]) * 0.5 + nx * offset * side;
        const tz = (a[1] + b[1]) * 0.5 + nz * offset * side;
        if (canPlace(tx, tz, 9.5)) {
          const isSakura = (treeCount % 3 !== 0); // 2/3 blooming pink sakura, 1/3 lush spring green!
          propGroup.add(makeTree(tx, tz, isSakura, 0.9 + (treeCount % 4) * 0.14));
          occupied.push([tx, tz]);
          treeCount++;
        }
      }
    }

    // 2) Place ~65 Wildflower Clusters & Bushes (especially around Hachiko, plazas & roadsides)
    let flowerCount = 0;
    for (let i = 0; i < 240 && flowerCount < 65; i++) {
      const ang = i * 2.39996;
      const rad = 14 + Math.sqrt(i / 240) * 145;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad;
      if (canPlace(fx, fz, 5.5)) {
        propGroup.add(makeFlowerCluster(fx, fz, i));
        occupied.push([fx, fz]);
        flowerCount++;
      }
    }

    // 3) Place Authentic Japanese Street Props (Vending Machines, Red Postboxes, Lamps, Benches)
    let propCount = 0;
    const vendColors = [0xff6b6b, 0x4ea8de, 0xfff3d6, 0x74c69d];
    for (let ri = 0; ri < roadList.length && propCount < 48; ri += 3) {
      const r = roadList[ri];
      if (!r.pts || r.pts.length < 2) continue;
      const a = r.pts[0], b = r.pts[1];
      const dx = b[0] - a[0], dz = b[1] - a[1];
      const len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len, nz = dx / len;
      const px = a[0] + nx * (r.w * 0.5 + 1.5);
      const pz = a[1] + nz * (r.w * 0.5 + 1.5);
      if (!canPlace(px, pz, 7.5)) continue;
      const yaw = Math.atan2(nx, nz) + Math.PI;
      const kind = propCount % 4;
      if (kind === 0) propGroup.add(makeStreetLamp(px, pz));
      else if (kind === 1) propGroup.add(makeCozyVendingMachine(px, pz, yaw, vendColors[propCount % vendColors.length]));
      else if (kind === 2) propGroup.add(makeParkBench(px, pz, yaw));
      else propGroup.add(makePostbox(px, pz, yaw));
      occupied.push([px, pz]);
      propCount++;
    }

    // 3.5) Dedicated Warm Shibuya Streetlamps encircling Scramble Crossing Plaza (glows cinematically at Night!)
    const scrambleLamps = [
      [-14.5, -13.5], [14.5, -13.5], [-16.5, 13.5], [16.5, 13.5], [-19.0, 0.5], [19.5, 0.5]
    ];
    for (const [lx, lz] of scrambleLamps) {
      if (mapApi && mapApi.isPointClear(lx, lz, 1.2)) {
        propGroup.add(makeStreetLamp(lx, lz));
        occupied.push([lx, lz]);
      }
    }

    // 4) Fluffy 3D Drifting Clouds across the spring sky!
    for (let i = 0; i < 14; i++) {
      const cx = (i * 53 % 320) - 160;
      const cy = 48 + (i % 4) * 7;
      const cz = (i * 89 % 320) - 160;
      const cl = makeCloud(cx, cy, cz, 0.9 + (i % 3) * 0.35);
      propGroup.add(cl);
      clouds.push({ mesh: cl, speed: 1.2 + (i % 3) * 0.5 });
    }

    // 5) Drifting Pink Sakura Petals (220 gentle particles!)
    const pCount = 220;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 260;
      pPos[i * 3 + 1] = 1 + Math.random() * 24;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 260;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xffb7c5,
      map: getPetalSpriteTexture(),
      size: 0.34,
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    });
    petalsPoints = new THREE.Points(pGeo, pMat);
    propGroup.add(petalsPoints);

    // 6) Moving Cute Mini Shibuya Vehicles ONLY along stitched long wide avenues (150m-340m, zero ping-ponging!)
    const longRoutes = (osm.vehicleRoutes && osm.vehicleRoutes.length)
      ? osm.vehicleRoutes
      : roadList.filter((r) => (r.t === 'primary' || r.t === 'secondary' || r.t === 'tertiary') && r.pts && r.pts.length >= 6);
    const styles = ['bus', 'taxi', 'van', 'pink', 'taxi', 'bus'];
    for (let i = 0; i < Math.min(6, longRoutes.length * 2); i++) {
      const baseRoute = longRoutes[i % longRoutes.length];
      if (!baseRoute || !baseRoute.pts || baseRoute.pts.length < 2) continue;
      // Alternate forward & reverse directions on opposite lanes (Japan left-hand drive!)
      const forward = i < longRoutes.length;
      const pts = forward ? baseRoute.pts : baseRoute.pts.slice().reverse();
      const mesh = makeMiniVehicle(styles[i % styles.length]);
      const startSeg = Math.floor(((i * 3) % Math.max(1, pts.length - 1)));
      mesh.position.set(pts[startSeg][0], 0, pts[startSeg][1]);
      propGroup.add(mesh);
      vehicles.push({
        mesh,
        pts,
        seg: startSeg,
        t: (i * 0.27) % 0.9,
        speed: styles[i % styles.length] === 'bus' ? 5.6 : 7.4,
        laneOffset: 2.0 // Japanese left-hand lane shift!
      });
    }
  }

  function update(dt, time, player) {
    // Drift clouds gently
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 180) c.mesh.position.x = -180;
    }

    // Swirl falling sakura petals gently in the breeze
    if (petalsPoints) {
      const arr = petalsPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (Math.sin(time + i) * 0.45 + 0.65) * dt;
        arr[i + 1] -= 0.75 * dt;
        arr[i + 2] += Math.cos(time * 0.8 + i) * 0.35 * dt;
        if (arr[i + 1] < 0.3) {
          arr[i + 1] = 22 + Math.random() * 5;
          arr[i] = (player ? player.x : 0) + (Math.random() - 0.5) * 120;
          arr[i + 2] = (player ? player.z : 0) + (Math.random() - 0.5) * 120;
        }
      }
      petalsPoints.geometry.attributes.position.needsUpdate = true;
    }

    // Smooth one-way Japanese left-lane cruising along long wide avenues (wraps cleanly at map edge!)
    for (const v of vehicles) {
      const a = v.pts[v.seg];
      const b = v.pts[v.seg + 1];
      if (!a || !b) {
        v.seg = 0;
        v.t = 0;
        continue;
      }
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.max(0.5, Math.hypot(dx, dz));

      // Politely yield if player is right in front!
      const distPlayer = player ? Math.hypot(v.mesh.position.x - player.x, v.mesh.position.z - player.z) : 99;
      if (distPlayer < 6.5) continue;

      v.t += (v.speed / segLen) * dt;
      if (v.t >= 1) {
        v.t = 0;
        v.seg += 1;
        if (v.seg >= v.pts.length - 1) {
          // Smooth wrap back to avenue entrance (never ping-pong in reverse!)
          v.seg = 0;
        }
        continue;
      }
      // Left-hand lane normal in XZ plane (heading (dx,dz) -> left is (dz, -dx))
      const lx = (dz / segLen) * (v.laneOffset || 2.0);
      const lz = (-dx / segLen) * (v.laneOffset || 2.0);
      const x = a[0] + dx * v.t + lx;
      const z = a[1] + dz * v.t + lz;
      v.mesh.position.set(x, 0, z);
      v.mesh.rotation.y = Math.atan2(dx, dz);
    }
  }

  function setTimeOfDay(mode) {
    const lampHex = mode === 'night' ? 0xffe066 : mode === 'sunset' ? 0xffcb77 : 0xfffdf2;
    for (const m of lampGlowMats) m.color.setHex(lampHex);
    const poolOp = mode === 'night' ? 0.78 : mode === 'sunset' ? 0.30 : 0.0;
    for (const pm of lampPoolMats) pm.opacity = poolOp;
    if (MAT.cloud) {
      if (mode === 'night') {
        MAT.cloud.color.setHex(0x2d3263);
        MAT.cloud.opacity = 0.58;
      } else if (mode === 'sunset') {
        MAT.cloud.color.setHex(0xffd6b0);
        MAT.cloud.opacity = 0.85;
      } else {
        MAT.cloud.color.setHex(0xffffff);
        MAT.cloud.opacity = 0.92;
      }
    }
    if (petalsPoints) {
      petalsPoints.material.color.setHex(mode === 'night' ? 0x90e0ef : 0xffb7c5);
    }
  }

  window.ShibuyaProps = {
    populate,
    update,
    setTimeOfDay
  };
})();
