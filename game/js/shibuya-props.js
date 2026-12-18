(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let propGroup = null;
  let clouds = [];
  let vehicles = [];
  let pedestrians = [];
  let trafficSignals = [];
  let petalsPoints = null;
  let lampGlowMats = [];
  let lampPoolMats = [];
  let cachedVendTex = null;
  let cachedLampPoolTex = null;
  let cachedPetalTex = null;
  let cachedBusTex = null;
  let cachedArchTex = null;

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
        g.fillStyle = (r === 2 && col < 2) ? '#ef4444' : '#0284c7';
        g.fillRect(11 + col * 18, y + 35, 11, 5);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    cachedVendTex = tex;
    return tex;
  }

  function getBusSignTexture() {
    if (cachedBusTex) return cachedBusTex;
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    g.fillStyle = '#0284c7';
    g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#ffffff';
    g.lineWidth = 8;
    g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ffffff';
    g.font = '900 30px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.fillText('渋谷', 64, 58);
    g.fillStyle = '#fde047';
    g.font = '900 22px sans-serif';
    g.fillText('BUS', 64, 92);
    cachedBusTex = new THREE.CanvasTexture(c);
    cachedBusTex.colorSpace = THREE.SRGBColorSpace;
    return cachedBusTex;
  }

  function getCenterGaiArchTexture() {
    if (cachedArchTex) return cachedArchTex;
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#ff5c8a');
    grad.addColorStop(0.5, '#f59e0b');
    grad.addColorStop(1, '#0ea5e9');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#fffdf7';
    g.fillRect(10, 12, 492, 104);
    g.strokeStyle = '#ff5c8a';
    g.lineWidth = 6;
    g.strokeRect(14, 16, 484, 96);
    g.fillStyle = '#1e293b';
    g.font = '900 44px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('渋谷センター街', 256, 54, 440);
    g.fillStyle = '#ff5c8a';
    g.font = '900 18px sans-serif';
    g.fillText('SHIBUYA CENTER-GAI · SHOPPING STREET', 256, 94, 440);
    cachedArchTex = new THREE.CanvasTexture(c);
    cachedArchTex.colorSpace = THREE.SRGBColorSpace;
    return cachedArchTex;
  }

  // Shared geometries for ultra-fast mobile rendering
  const GEO = {
    trunk: new THREE.CylinderGeometry(0.18, 0.28, 2.3, 7),
    puffLg: new THREE.DodecahedronGeometry(1.45, 1),
    puffMd: new THREE.DodecahedronGeometry(1.05, 1),
    puffSm: new THREE.DodecahedronGeometry(0.75, 1),
    flowerHead: new THREE.SphereGeometry(0.16, 6, 5),
    bush: new THREE.DodecahedronGeometry(0.55, 1),
    lampBase: new THREE.CylinderGeometry(0.18, 0.24, 0.45, 8),
    lampPole: new THREE.CylinderGeometry(0.075, 0.11, 4.6, 8),
    lampArm: new THREE.BoxGeometry(0.09, 0.09, 0.95),
    lampShade: new THREE.ConeGeometry(0.38, 0.28, 8),
    lampGlobe: new THREE.SphereGeometry(0.24, 8, 8),
    lampFlag: new THREE.PlaneGeometry(0.52, 1.05),
    postBody: new THREE.BoxGeometry(0.55, 1.3, 0.45),
    postCap: new THREE.BoxGeometry(0.64, 0.16, 0.54),
    benchSeat: new THREE.BoxGeometry(1.9, 0.12, 0.58),
    benchBack: new THREE.BoxGeometry(1.9, 0.45, 0.1),
    benchLeg: new THREE.BoxGeometry(0.1, 0.45, 0.48),
    vendBody: new THREE.BoxGeometry(1.15, 2.1, 0.78),
    vendGlass: new THREE.PlaneGeometry(0.88, 1.05),
    binBody: new THREE.BoxGeometry(0.46, 0.92, 0.46),
    planterBox: new THREE.BoxGeometry(2.3, 0.58, 0.95),
    planterSoil: new THREE.BoxGeometry(2.1, 0.1, 0.76),
    guardPost: new THREE.CylinderGeometry(0.045, 0.045, 0.82, 6),
    guardRail: new THREE.BoxGeometry(3.2, 0.08, 0.08),
    bollard: new THREE.CylinderGeometry(0.09, 0.1, 0.78, 8),
    // Strolling pedestrians
    pedLeg: new THREE.CylinderGeometry(0.11, 0.12, 0.62, 6),
    pedTorso: new THREE.CylinderGeometry(0.22, 0.26, 0.74, 8),
    pedHead: new THREE.SphereGeometry(0.24, 10, 8),
    pedHair: new THREE.SphereGeometry(0.26, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58),
    pedBag: new THREE.BoxGeometry(0.26, 0.34, 0.12)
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
    iron: Toon.toonMat(0x334155),
    ironLight: Toon.toonMat(0x64748b),
    guardWhite: Toon.toonMat(0xf8fafc),
    brick: Toon.toonMat(0xc88a65),
    soil: Toon.toonMat(0x5c4033),
    postRed: Toon.toonMat(0xe63946),
    white: Toon.toonMat(0xfffdf7),
    skin: Toon.toonMat(0xffe1c6),
    pantsDark: Toon.toonMat(0x334155),
    pantsBlue: Toon.toonMat(0x3b5998),
    cloud: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 }),
    flowers: [0xff8fab, 0xffd166, 0xffffff, 0xc8b6ff, 0x90e0ef].map((c) => Toon.toonMat(c)),
    banners: [0xff5c8a, 0x38bdf8, 0xf59e0b, 0x52b788].map((c) => new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })),
    pedOutfits: [0xff6b8b, 0x38bdf8, 0xf59e0b, 0x74c69d, 0xa855f7, 0x1e293b, 0xf472b6, 0x0ea5e9, 0xec4899, 0x64748b].map((c) => Toon.toonMat(c)),
    pedHairs: [0x2d2424, 0x5c3a21, 0x1e293b, 0x8d5524, 0x4a3222].map((c) => Toon.toonMat(c))
  };

  function makeTree(x, z, isSakura, scale) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const s = scale || 1.0;
    g.scale.setScalar(s);
    g.add(Toon.makeContactShadow(1.75, 0.65));

    // Neat stone tree pit curb around sidewalk trees!
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.16, 1.15), MAT.brick);
    curb.position.y = 0.08;
    const dirt = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.92), MAT.soil);
    dirt.position.y = 0.09;
    g.add(curb, dirt);

    const trunk = new THREE.Mesh(GEO.trunk, MAT.trunk);
    trunk.position.y = 1.18;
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

  function makePlanterBox(x, z, yaw, seed) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.35, 0.48));
    const box = new THREE.Mesh(GEO.planterBox, MAT.brick);
    Toon.addOutline(box, 1.04, 0x3b2f2f);
    box.position.y = 0.29;
    const soil = new THREE.Mesh(GEO.planterSoil, MAT.soil);
    soil.position.y = 0.56;
    g.add(box, soil);
    for (let i = -1; i <= 1; i++) {
      const b = new THREE.Mesh(GEO.bush, (seed + i) % 2 === 0 ? MAT.leaf1 : MAT.leaf2);
      b.scale.set(0.82, 0.68, 0.72);
      b.position.set(i * 0.68, 0.78, 0);
      g.add(b);
      const fl = new THREE.Mesh(GEO.flowerHead, MAT.flowers[(seed + i + 4) % MAT.flowers.length]);
      fl.position.set(i * 0.68 + 0.14, 1.05, 0.12);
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

  function makeStreetLamp(x, z, yaw, bannerIdx) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.6, 0.5));
    const base = new THREE.Mesh(GEO.lampBase, MAT.iron);
    base.position.y = 0.22;
    const pole = new THREE.Mesh(GEO.lampPole, MAT.iron);
    pole.position.y = 2.4;
    const arm = new THREE.Mesh(GEO.lampArm, MAT.iron);
    arm.position.set(0, 4.68, 0.42);
    const shade = new THREE.Mesh(GEO.lampShade, MAT.iron);
    shade.position.set(0, 4.55, 0.85);
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xfff8dc });
    lampGlowMats.push(glowMat);
    const globe = new THREE.Mesh(GEO.lampGlobe, glowMat);
    globe.position.set(0, 4.35, 0.85);

    // Colorful Tokyo district street banner flag hanging cleanly from lamp post!
    if (bannerIdx !== undefined && bannerIdx >= 0) {
      const flag = new THREE.Mesh(GEO.lampFlag, MAT.banners[bannerIdx % MAT.banners.length]);
      flag.position.set(0, 3.45, 0.34);
      flag.rotation.y = Math.PI / 2;
      g.add(flag);
    }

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
    pool.position.set(0, 0.07, 0.5);
    g.add(base, pole, arm, shade, globe, pool);
    return g;
  }

  function makeTrafficLight(x, z, yaw, phaseOffset) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(0.6, 0.55));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 5.4, 8), MAT.iron);
    pole.position.y = 2.7;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 2.3), MAT.iron);
    arm.position.set(0, 5.15, 1.1);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 1.38), MAT.iron);
    Toon.addOutline(box, 1.05, 0x0f172a);
    box.position.set(0, 5.05, 1.65);

    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const yelMat = new THREE.MeshBasicMaterial({ color: 0x52525b });
    const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    const lensGeo = new THREE.SphereGeometry(0.13, 8, 6);
    const lRed = new THREE.Mesh(lensGeo, redMat); lRed.position.set(0.17, 5.05, 1.25);
    const lYel = new THREE.Mesh(lensGeo, yelMat); lYel.position.set(0.17, 5.05, 1.65);
    const lGrn = new THREE.Mesh(lensGeo, grnMat); lGrn.position.set(0.17, 5.05, 2.05);

    // Pedestrian signal box lower on pole
    const pedBox = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.68, 0.28), MAT.iron);
    pedBox.position.set(0, 3.05, 0.22);
    const pedLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.06), grnMat);
    pedLamp.position.set(0, 2.88, 0.36);

    g.add(pole, arm, box, lRed, lYel, lGrn, pedBox, pedLamp);
    trafficSignals.push({ redMat, yelMat, grnMat, phase: phaseOffset || 0 });
    return g;
  }

  function makeGuardrail(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const topRail = new THREE.Mesh(GEO.guardRail, MAT.guardWhite);
    topRail.position.y = 0.78;
    const midRail = new THREE.Mesh(GEO.guardRail, MAT.guardWhite);
    midRail.position.y = 0.44;
    for (const px of [-1.45, 0, 1.45]) {
      const p = new THREE.Mesh(GEO.guardPost, MAT.guardWhite);
      p.position.set(px, 0.41, 0);
      g.add(p);
    }
    g.add(topRail, midRail);
    return g;
  }

  function makeCozyVendingMachine(x, z, yaw, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(1.05, 0.65));
    const body = new THREE.Mesh(GEO.vendBody, Toon.toonMat(colorHex || 0xff6b6b));
    Toon.addOutline(body, 1.05, 0x3b2f2f);
    body.position.y = 1.05;
    const glass = new THREE.Mesh(GEO.vendGlass, new THREE.MeshBasicMaterial({ map: getVendingTexture() }));
    glass.position.set(0, 1.32, 0.405);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.28, 0.05), MAT.iron);
    slot.position.set(0, 0.42, 0.405);
    // Authentic Japanese PET-bottle/can recycling bin right beside the vending machine!
    const bin = new THREE.Mesh(GEO.binBody, MAT.white);
    Toon.addOutline(bin, 1.06, 0x3b2f2f);
    bin.position.set(0.88, 0.46, 0.05);
    const binLid = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.14, 0.50), Toon.toonMat(0x0ea5e9));
    binLid.position.set(0.88, 0.96, 0.05);
    g.add(body, glass, slot, bin, binLid);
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

  function makeCafeParasol(x, z, colorHex) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(Toon.makeContactShadow(1.5, 0.55));
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.45, 8), MAT.wood);
    pole.position.y = 1.22;
    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.08, 12), MAT.white);
    Toon.addOutline(table, 1.04, 0x3b2f2f);
    table.position.y = 0.78;
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.62, 10), Toon.toonMat(colorHex || 0xff8fab));
    Toon.addOutline(umb, 1.03, 0x3b2f2f);
    umb.position.y = 2.48;
    g.add(pole, table, umb);
    for (const sx of [-0.92, 0.92]) {
      const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.46, 8), MAT.wood);
      ch.position.set(sx, 0.23, 0);
      g.add(ch);
    }
    return g;
  }

  function makeBusShelter(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    g.add(Toon.makeContactShadow(2.2, 0.55));
    const roof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.8, 0.16, 1.55), 0x0284c7, {}, 1.03);
    roof.position.set(0, 2.55, 0);
    const backGlass = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 2.1, 0.08),
      new THREE.MeshToonMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.65, gradientMap: Toon.getToonGradient() })
    );
    backGlass.position.set(0, 1.32, -0.64);
    for (const px of [-1.72, 1.72]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 8), MAT.iron);
      p.position.set(px, 1.25, -0.62);
      g.add(p);
    }
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.46), MAT.wood);
    bench.position.set(-0.2, 0.52, -0.25);
    // Classic Japanese Bus Stop round blue sign pole
    const signPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 8), MAT.white);
    signPole.position.set(2.15, 1.18, 0.25);
    const disk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.36, 0.08, 16),
      new THREE.MeshBasicMaterial({ map: getBusSignTexture() })
    );
    disk.rotation.x = Math.PI / 2;
    disk.position.set(2.15, 2.25, 0.25);
    g.add(roof, backGlass, bench, signPole, disk);
    return g;
  }

  function makeBikeRack(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.08, 0.75), MAT.ironLight);
    base.position.y = 0.04;
    g.add(base);
    const bikeCols = [0xef4444, 0x38bdf8, 0xf59e0b];
    const whGeo = new THREE.TorusGeometry(0.28, 0.04, 6, 12);
    for (let i = 0; i < 3; i++) {
      const bx = -0.8 + i * 0.8;
      const bMat = Toon.toonMat(bikeCols[i]);
      const w1 = new THREE.Mesh(whGeo, MAT.iron); w1.rotation.y = Math.PI / 2; w1.position.set(bx, 0.3, -0.45);
      const w2 = w1.clone(); w2.position.z = 0.45;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.92), bMat); frame.position.set(bx, 0.58, 0);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.06), MAT.iron); bar.position.set(bx, 0.92, 0.35);
      g.add(w1, w2, frame, bar);
    }
    return g;
  }

  function makeCenterGaiArch(x, z, yaw) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    for (const sx of [-3.6, 3.6]) {
      const p = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.22, 0.28, 5.6, 10), 0xff5c8a, {}, 1.05);
      p.position.set(sx, 2.8, 0);
      g.add(p);
    }
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(7.8, 1.65, 0.45),
      new THREE.MeshBasicMaterial({ map: getCenterGaiArchTexture() })
    );
    Toon.addOutline(sign, 1.03, 0x1e293b);
    sign.position.set(0, 5.4, 0);
    g.add(sign);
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

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff3b0 });
    const hl1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), hlMat);
    hl1.position.set(-wid * 0.32, 0.75, len / 2 + 0.02);
    const hl2 = hl1.clone(); hl2.position.x = wid * 0.32;
    g.add(hl1, hl2);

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

  function makeStrollingPedestrian(idx) {
    const g = new THREE.Group();
    g.add(Toon.makeContactShadow(0.48, 0.5));
    const pantsMat = idx % 2 === 0 ? MAT.pantsDark : MAT.pantsBlue;
    const outfitMat = MAT.pedOutfits[idx % MAT.pedOutfits.length];
    const hairMat = MAT.pedHairs[idx % MAT.pedHairs.length];

    const legL = new THREE.Mesh(GEO.pedLeg, pantsMat);
    legL.position.set(-0.11, 0.32, 0);
    const legR = new THREE.Mesh(GEO.pedLeg, pantsMat);
    legR.position.set(0.11, 0.32, 0);
    const torso = new THREE.Mesh(GEO.pedTorso, outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    torso.position.y = 0.96;
    const head = new THREE.Mesh(GEO.pedHead, MAT.skin);
    Toon.addOutline(head, 1.07, 0x2d2424);
    head.position.y = 1.54;
    const hair = new THREE.Mesh(GEO.pedHair, hairMat);
    hair.position.y = 1.58;
    g.add(legL, legR, torso, head, hair);

    if (idx % 3 === 0) {
      const bag = new THREE.Mesh(GEO.pedBag, MAT.flowers[idx % MAT.flowers.length]);
      bag.position.set(0.28, 0.72, 0.05);
      g.add(bag);
    }
    return { group: g, legL, legR };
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
    pedestrians = [];
    trafficSignals = [];
    lampGlowMats = [];
    lampPoolMats = [];

    const mapApi = window.ShibuyaMap;
    const cleanData = mapApi && mapApi.getCleanRoads ? mapApi.getCleanRoads() : null;
    const vehRoads = cleanData ? cleanData.vehRoads : [];
    const walkRoads = cleanData ? cleanData.walkRoads : [];
    const intersections = cleanData ? cleanData.intersections : [];
    const roadList = vehRoads.length ? vehRoads.concat(walkRoads) : (osm.roads || []);

    const occupied = (npcs || []).map((n) => [n.x, n.z]);
    const dbShops = (window.KotobaStudy && window.KotobaStudy.db && window.KotobaStudy.db.shops) || [];
    for (const s of dbShops) {
      occupied.push([s.wx, s.wz], [s.doorX, s.doorZ], [s.doorX + Math.sin(s.yaw) * 3.2, s.doorZ + Math.cos(s.yaw) * 3.2]);
    }
    // Keep Scramble center, Hachiko, Quest Board, Quiz Board, North Gate clear
    occupied.push([0, 0], [0, 6], [18, 46], [38, 56], [28, 16], [0, -21], [0, -24], [0, -27], [13.5, -13.5], [-15.5, 13.5]);

    function canPlace(x, z, minClear, roadPad) {
      if (Math.abs(x) > 158 || Math.abs(z) > 158) return false;
      if (mapApi && !mapApi.isPointClear(x, z, 1.8)) return false;
      if (mapApi && mapApi.isOnVehicularRoad && mapApi.isOnVehicularRoad(x, z, roadPad !== undefined ? roadPad : 0.75)) return false;
      for (const [ox, oz] of occupied) {
        if (Math.hypot(x - ox, z - oz) < minClear) return false;
      }
      return true;
    }

    // 1) Iconic Shibuya Scramble Crossing 4 Corner Traffic Lights + Arched Streetlamps!
    const scrambleCorners = [
      { x: -16.2, z: -14.8, yaw: Math.PI * 0.25 },
      { x: 16.4, z: -15.2, yaw: -Math.PI * 0.25 },
      { x: -16.8, z: 14.8, yaw: Math.PI * 0.75 },
      { x: 16.8, z: 15.2, yaw: -Math.PI * 0.75 }
    ];
    scrambleCorners.forEach((sc, idx) => {
      if (mapApi && mapApi.isPointClear(sc.x, sc.z, 1.0)) {
        propGroup.add(makeTrafficLight(sc.x, sc.z, sc.yaw, idx % 2 === 0 ? 0 : 1));
        occupied.push([sc.x, sc.z]);
      }
    });

    // Traffic Lights at major vehicular intersections across Shibuya!
    let sigCount = 0;
    for (const ix of intersections) {
      if (sigCount >= 14) break;
      const off = Math.max(5.5, ix.w * 0.5 + 2.2);
      const sx = ix.x + Math.cos(ix.ang1 + 0.78) * off;
      const sz = ix.z + Math.sin(ix.ang1 + 0.78) * off;
      if (canPlace(sx, sz, 6.5, 0.3)) {
        propGroup.add(makeTrafficLight(sx, sz, Math.atan2(ix.x - sx, ix.z - sz), sigCount % 2));
        occupied.push([sx, sz]);
        sigCount++;
      }
    }

    // 2) Shibuya Center-gai Iconic Welcome Arch spanning cleanly ACROSS the brick shopping street!
    const archPos = { x: -14.1, z: -27.25 };
    if (mapApi && mapApi.isPointClear(archPos.x, archPos.z, 1.0)) {
      propGroup.add(makeCenterGaiArch(archPos.x, archPos.z, 0.78));
      occupied.push([archPos.x, archPos.z]);
    }

    // 3) Sidewalk Guardrails (ガードレール) & Arched Streetlamps with Shibuya Flags along Major Avenues!
    let railCount = 0;
    let lampCount = 0;
    for (let ri = 0; ri < vehRoads.length; ri++) {
      const r = vehRoads[ri];
      const hw = Math.max(r.w, 6.6) * 0.5;
      for (let pi = 0; pi < r.pts.length - 1; pi++) {
        const a = r.pts[pi], b = r.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 6.5) continue;
        const nx = -dz / len, nz = dx / len;
        const segYaw = Math.atan2(dx, dz);
        const mx = (a[0] + b[0]) * 0.5;
        const mz = (a[1] + b[1]) * 0.5;

        for (const side of [1, -1]) {
          // Guardrail right along avenue curb
          if (railCount < 42 && len >= 9.0 && (pi + ri) % 2 === 0) {
            const gx = mx + nx * (hw + 1.15) * side;
            const gz = mz + nz * (hw + 1.15) * side;
            if (canPlace(gx, gz, 5.2, 0.2)) {
              propGroup.add(makeGuardrail(gx, gz, segYaw + Math.PI / 2));
              occupied.push([gx, gz]);
              railCount++;
            }
          }
          // Arched streetlamp with banner facing the street
          if (lampCount < 46 && (pi + (side > 0 ? 0 : 1)) % 2 === 0) {
            const lx = a[0] + dx * 0.28 + nx * (hw + 1.7) * side;
            const lz = a[1] + dz * 0.28 + nz * (hw + 1.7) * side;
            if (canPlace(lx, lz, 9.0, 0.5)) {
              const faceRoadYaw = Math.atan2(-nx * side, -nz * side);
              propGroup.add(makeStreetLamp(lx, lz, faceRoadYaw, lampCount));
              occupied.push([lx, lz]);
              lampCount++;
            }
          }
        }
      }
    }

    // 4) Lush Sakura & Spring Green Street Trees along Sidewalks & Parks (strictly off asphalt!)
    let treeCount = 0;
    for (let ri = 0; ri < roadList.length && treeCount < 88; ri++) {
      const r = roadList[ri];
      if (!r.pts || r.pts.length < 2) continue;
      for (let pi = 0; pi < r.pts.length - 1 && treeCount < 88; pi++) {
        const a = r.pts[pi], b = r.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 4) continue;
        const nx = -dz / len, nz = dx / len;
        const side = (ri + pi) % 2 === 0 ? 1 : -1;
        const offset = Math.max(r.w, 6.4) * 0.5 + 2.7;
        const tx = (a[0] + b[0]) * 0.5 + nx * offset * side;
        const tz = (a[1] + b[1]) * 0.5 + nz * offset * side;
        if (canPlace(tx, tz, 8.8, 1.3)) {
          const isSakura = (treeCount % 3 !== 0);
          propGroup.add(makeTree(tx, tz, isSakura, 0.92 + (treeCount % 4) * 0.14));
          occupied.push([tx, tz]);
          treeCount++;
        }
      }
    }

    // Fill Northeast Miyashita Park & East Plaza green voids with a cozy sakura park grove!
    const parkSpots = [
      [78, -68], [88, -82], [68, -84], [96, -60], [108, -85], [116, -104], [84, -106], [70, -48],
      [112, 42], [126, 28], [108, 60], [26, 54], [10, 52], [28, 38], [-22, 18], [-24, -14], [22, -16]
    ];
    parkSpots.forEach(([px, pz], idx) => {
      if (canPlace(px, pz, 5.5, 1.2)) {
        propGroup.add(makeTree(px, pz, idx % 2 === 0, 1.05 + (idx % 3) * 0.12));
        occupied.push([px, pz]);
      }
    });

    // 5) Rich Tokyo Street Furniture (Planters, Vending+Bins, Benches, Postboxes, Bus Shelters, Bike Racks, Cafe Parasols!)
    let furnCount = 0;
    let busCount = 0;
    const vendColors = [0xff6b6b, 0x4ea8de, 0xfff3d6, 0x74c69d];
    const parasolCols = [0xff8fab, 0x38bdf8, 0xfbbf24, 0x74c69d];

    for (let ri = 0; ri < roadList.length && furnCount < 96; ri++) {
      const r = roadList[ri];
      if (!r.pts || r.pts.length < 2) continue;
      for (let pi = 0; pi < r.pts.length - 1 && furnCount < 96; pi += 2) {
        const a = r.pts[pi], b = r.pts[pi + 1];
        const dx = b[0] - a[0], dz = b[1] - a[1];
        const len = Math.hypot(dx, dz);
        if (len < 4.5) continue;
        const nx = -dz / len, nz = dx / len;
        const side = (ri + pi) % 2 === 0 ? 1 : -1;
        const offset = Math.max(r.w, 6.2) * 0.5 + 2.05;
        const px = (a[0] + b[0]) * 0.5 + nx * offset * side;
        const pz = (a[1] + b[1]) * 0.5 + nz * offset * side;
        if (!canPlace(px, pz, 5.6, 0.9)) continue;

        const faceRoadYaw = Math.atan2(-nx * side, -nz * side);
        const kind = furnCount % 7;
        if (kind === 0 || kind === 3) {
          propGroup.add(makePlanterBox(px, pz, faceRoadYaw, furnCount));
        } else if (kind === 1) {
          propGroup.add(makeCozyVendingMachine(px, pz, faceRoadYaw, vendColors[furnCount % vendColors.length]));
        } else if (kind === 2) {
          propGroup.add(makeParkBench(px, pz, faceRoadYaw));
        } else if (kind === 4) {
          propGroup.add(makeBikeRack(px, pz, faceRoadYaw));
        } else if (kind === 5 && busCount < 6 && (r.t === 'tertiary' || r.t === 'secondary')) {
          propGroup.add(makeBusShelter(px, pz, faceRoadYaw));
          busCount++;
        } else if (kind === 6) {
          propGroup.add(makePostbox(px, pz, faceRoadYaw));
        } else {
          propGroup.add(makeCafeParasol(px, pz, parasolCols[furnCount % parasolCols.length]));
        }
        occupied.push([px, pz]);
        furnCount++;
      }
    }

    // Cozy Cafe Parasols & Benches around Hachiko Square & Miyashita Park Plazas
    const plazaFurniture = [
      [14, 42, 'parasol'], [22, 42, 'bench'], [15, 51, 'bench'], [23, 50, 'parasol'],
      [76, -74, 'parasol'], [84, -76, 'bench'], [90, -68, 'parasol'],
      [-20, 12, 'planter'], [-20, 18, 'bench'], [21, -12, 'planter'], [18, -19, 'bench']
    ];
    plazaFurniture.forEach(([fx, fz, kind], idx) => {
      if (!canPlace(fx, fz, 3.6, 0.8)) return;
      if (kind === 'parasol') propGroup.add(makeCafeParasol(fx, fz, parasolCols[idx % parasolCols.length]));
      else if (kind === 'bench') propGroup.add(makeParkBench(fx, fz, idx * 0.9));
      else propGroup.add(makePlanterBox(fx, fz, idx * 0.6, idx));
      occupied.push([fx, fz]);
    });

    // 6) Wildflower Clusters & Bushes (strictly off vehicular roads!)
    let flowerCount = 0;
    for (let i = 0; i < 280 && flowerCount < 75; i++) {
      const ang = i * 2.39996;
      const rad = 18 + Math.sqrt(i / 280) * 142;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad;
      if (canPlace(fx, fz, 4.8, 1.35)) {
        propGroup.add(makeFlowerCluster(fx, fz, i));
        occupied.push([fx, fz]);
        flowerCount++;
      }
    }

    // 7) 28 Animated Strolling Shibuya Pedestrians (Scramble Crossers + Sidewalk Walkers!)
    // First 8 pedestrians actively stroll across Scramble Crossing diagonals & perimeter crosswalks!
    const scramblePaths = [
      [[-14, -11], [14, -11]],
      [[14, 11], [-14, 11]],
      [[-11, -13], [-11, 13]],
      [[11, 13], [11, -13]],
      [[-12, -12], [12, 12]],
      [[12, -12], [-12, 12]],
      [[-13, -10], [12, -10]],
      [[13, 10], [-12, 10]]
    ];
    for (let i = 0; i < scramblePaths.length; i++) {
      const ped = makeStrollingPedestrian(i);
      const pts = scramblePaths[i];
      propGroup.add(ped.group);
      pedestrians.push({
        ...ped,
        pts,
        seg: 0,
        dir: 1,
        t: (i * 0.19) % 0.9,
        speed: 1.85 + (i % 3) * 0.35,
        phase: i * 1.1
      });
    }

    // Remaining 20 pedestrians stroll smoothly along real cleaned pedestrian walkways & Center-gai!
    const goodWalks = walkRoads.filter((r) => r.pts && r.pts.length >= 2 && Math.hypot(r.pts[0][0], r.pts[0][1]) < 140);
    for (let i = 0; i < 20 && goodWalks.length > 0; i++) {
      const r = goodWalks[(i * 3) % goodWalks.length];
      const ped = makeStrollingPedestrian(i + 8);
      propGroup.add(ped.group);
      pedestrians.push({
        ...ped,
        pts: r.pts,
        seg: i % Math.max(1, r.pts.length - 1),
        dir: i % 2 === 0 ? 1 : -1,
        t: (i * 0.23) % 0.95,
        speed: 1.7 + (i % 4) * 0.3,
        phase: i * 0.9
      });
    }

    // 8) Fluffy 3D Drifting Clouds across the spring sky!
    for (let i = 0; i < 14; i++) {
      const cx = (i * 53 % 320) - 160;
      const cy = 48 + (i % 4) * 7;
      const cz = (i * 89 % 320) - 160;
      const cl = makeCloud(cx, cy, cz, 0.9 + (i % 3) * 0.35);
      propGroup.add(cl);
      clouds.push({ mesh: cl, speed: 1.2 + (i % 3) * 0.5 });
    }

    // 9) Drifting Pink Sakura Petals (240 gentle particles!)
    const pCount = 240;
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

    // 10) Moving Cute Mini Shibuya Vehicles ONLY along stitched long wide avenues!
    const longRoutes = (osm.vehicleRoutes && osm.vehicleRoutes.length)
      ? osm.vehicleRoutes
      : vehRoads.filter((r) => (r.t === 'primary' || r.t === 'secondary' || r.t === 'tertiary') && r.pts && r.pts.length >= 6);
    const styles = ['bus', 'taxi', 'van', 'pink', 'taxi', 'bus'];
    for (let i = 0; i < Math.min(6, longRoutes.length * 2); i++) {
      const baseRoute = longRoutes[i % longRoutes.length];
      if (!baseRoute || !baseRoute.pts || baseRoute.pts.length < 2) continue;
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
        laneOffset: 2.0
      });
    }
  }

  function update(dt, time, player) {
    // Drift clouds gently
    for (const c of clouds) {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 180) c.mesh.position.x = -180;
    }

    // Cycle Tokyo Traffic Lights gently (12s cycle)
    const sigCycle = time % 12;
    for (const s of trafficSignals) {
      const localT = (sigCycle + s.phase * 6) % 12;
      const isGreen = localT < 5.2;
      const isYellow = localT >= 5.2 && localT < 6.4;
      s.grnMat.color.setHex(isGreen ? 0x22c55e : 0x1e293b);
      s.yelMat.color.setHex(isYellow ? 0xfacc15 : 0x1e293b);
      s.redMat.color.setHex(!isGreen && !isYellow ? 0xef4444 : 0x1e293b);
    }

    // Animate 28 Strolling Shibuya Pedestrians
    for (const p of pedestrians) {
      const a = p.pts[p.seg];
      const b = p.pts[p.seg + 1];
      if (!a || !b) {
        p.seg = 0;
        p.t = 0;
        continue;
      }
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      const segLen = Math.max(0.5, Math.hypot(dx, dz));
      const distPlayer = player ? Math.hypot(p.group.position.x - player.x, p.group.position.z - player.z) : 99;

      if (distPlayer > 2.0) {
        p.t += p.dir * (p.speed / segLen) * dt;
        if (p.t >= 1) {
          if (p.seg < p.pts.length - 2) { p.seg++; p.t = 0; }
          else { p.t = 1; p.dir = -1; }
        } else if (p.t <= 0) {
          if (p.seg > 0) { p.seg--; p.t = 1; }
          else { p.t = 0; p.dir = 1; }
        }
        const walkSwing = Math.sin(time * 7.5 + p.phase) * 0.45;
        p.legL.rotation.x = walkSwing;
        p.legR.rotation.x = -walkSwing;
      } else {
        p.legL.rotation.x *= 0.85;
        p.legR.rotation.x *= 0.85;
      }
      const x = a[0] + dx * p.t;
      const z = a[1] + dz * p.t;
      p.group.position.set(x, 0, z);
      p.group.rotation.y = Math.atan2(dx * p.dir, dz * p.dir);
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

    // Smooth one-way Japanese left-lane cruising along long wide avenues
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

      const distPlayer = player ? Math.hypot(v.mesh.position.x - player.x, v.mesh.position.z - player.z) : 99;
      if (distPlayer < 6.5) continue;

      v.t += (v.speed / segLen) * dt;
      if (v.t >= 1) {
        v.t = 0;
        v.seg += 1;
        if (v.seg >= v.pts.length - 1) v.seg = 0;
        continue;
      }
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
