(function () {
  const THREE = window.THREE;

  let cachedGradient = null;
  function getToonGradient() {
    if (cachedGradient) return cachedGradient;
    const data = new Uint8Array([
      78, 78, 105, 255,
      148, 148, 178, 255,
      218, 218, 238, 255,
      255, 255, 255, 255
    ]);
    const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    cachedGradient = tex;
    return tex;
  }

  function toonMat(color, opts) {
    const o = opts || {};
    return new THREE.MeshToonMaterial({
      color: color,
      gradientMap: getToonGradient(),
      emissive: o.emissive !== undefined ? o.emissive : 0x000000,
      emissiveIntensity: o.emissiveIntensity !== undefined ? o.emissiveIntensity : 0.0,
      transparent: !!o.transparent,
      opacity: o.opacity !== undefined ? o.opacity : 1.0,
      side: o.side || THREE.FrontSide
    });
  }

  const outlineMatCache = {};
  function getOutlineMat(colorHex) {
    const k = colorHex || 0x070a15;
    if (!outlineMatCache[k]) {
      outlineMatCache[k] = new THREE.MeshBasicMaterial({
        color: k,
        side: THREE.BackSide
      });
    }
    return outlineMatCache[k];
  }

  function addOutline(mesh, scaleFactor, colorHex) {
    const s = scaleFactor || 1.07;
    const out = new THREE.Mesh(mesh.geometry, getOutlineMat(colorHex));
    out.scale.setScalar(s);
    mesh.add(out);
    return out;
  }

  function makeOutlinedMesh(geo, color, opts, outlineScale) {
    const m = new THREE.Mesh(geo, toonMat(color, opts));
    addOutline(m, outlineScale || 1.07, opts && opts.outlineColor);
    return m;
  }

  function createAnimeSkyDome() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#070a1e');
    grad.addColorStop(0.30, '#161a47');
    grad.addColorStop(0.52, '#341e66');
    grad.addColorStop(0.68, '#7a2575');
    grad.addColorStop(0.79, '#2e2259');
    grad.addColorStop(1.0, '#0b0f22');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);

    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 70; i++) {
      const sx = (i * 83) % 512;
      const sy = (i * 47) % 210;
      const r = (i % 3 === 0) ? 1.8 : 1.0;
      g.beginPath();
      g.arc(sx, sy, r, 0, Math.PI * 2);
      g.fill();
    }

    g.fillStyle = '#fff5cc';
    g.beginPath();
    g.arc(380, 120, 26, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#161a47';
    g.beginPath();
    g.arc(390, 114, 22, 0, Math.PI * 2);
    g.fill();

    g.fillStyle = 'rgba(0, 240, 255, 0.2)';
    g.fillRect(0, 320, 512, 16);
    g.fillStyle = 'rgba(255, 42, 122, 0.25)';
    g.fillRect(0, 336, 512, 24);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Mesh(
      new THREE.SphereGeometry(140, 24, 16),
      new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false })
    );
  }

  function createScrambleGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');

    g.fillStyle = '#1e2640';
    g.fillRect(0, 0, 1024, 1024);

    g.fillStyle = '#323e66';
    const cornerSize = 310;
    g.fillRect(0, 0, cornerSize, cornerSize);
    g.fillRect(1024 - cornerSize, 0, cornerSize, cornerSize);
    g.fillRect(0, 1024 - cornerSize, cornerSize, cornerSize);
    g.fillRect(1024 - cornerSize, 1024 - cornerSize, cornerSize, cornerSize);

    g.strokeStyle = '#090c18';
    g.lineWidth = 8;
    g.strokeRect(0, 0, cornerSize, cornerSize);
    g.strokeRect(1024 - cornerSize, 0, cornerSize, cornerSize);
    g.strokeRect(0, 1024 - cornerSize, cornerSize, cornerSize);
    g.strokeRect(1024 - cornerSize, 1024 - cornerSize, cornerSize, cornerSize);

    g.strokeStyle = '#ffd53d';
    g.lineWidth = 5;
    g.strokeRect(12, 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(1024 - cornerSize + 12, 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(12, 1024 - cornerSize + 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(1024 - cornerSize + 12, 1024 - cornerSize + 12, cornerSize - 24, cornerSize - 24);

    const r1 = g.createRadialGradient(340, 340, 10, 340, 340, 150);
    r1.addColorStop(0, 'rgba(255, 42, 122, 0.42)');
    r1.addColorStop(1, 'rgba(255, 42, 122, 0)');
    g.fillStyle = r1;
    g.fillRect(180, 180, 320, 320);

    const r2 = g.createRadialGradient(690, 360, 10, 690, 360, 155);
    r2.addColorStop(0, 'rgba(0, 240, 255, 0.4)');
    r2.addColorStop(1, 'rgba(0, 240, 255, 0)');
    g.fillStyle = r2;
    g.fillRect(520, 200, 340, 340);

    g.fillStyle = '#edf4ff';
    g.strokeStyle = '#0a0e1d';
    g.lineWidth = 3;
    function drawStripe(x, y, w, h) {
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
    }
    for (let x = 350; x <= 640; x += 42) {
      drawStripe(x, 235, 22, 85);
      drawStripe(x, 704, 22, 85);
    }
    for (let y = 350; y <= 640; y += 42) {
      drawStripe(235, y, 85, 22);
      drawStripe(704, y, 85, 22);
    }
    g.save();
    g.translate(512, 512);
    g.rotate(Math.PI / 4);
    for (let x = -195; x <= 185; x += 44) drawStripe(x, -36, 22, 72);
    g.rotate(Math.PI / 2);
    for (let x = -195; x <= 185; x += 44) drawStripe(x, -36, 22, 72);
    g.restore();

    g.fillStyle = 'rgba(255, 213, 61, 0.78)';
    for (let i = 20; i < 210; i += 36) {
      g.fillRect(508, i, 8, 20);
      g.fillRect(508, 1024 - i - 20, 8, 20);
      g.fillRect(i, 508, 20, 8);
      g.fillRect(1024 - i - 20, 508, 20, 8);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }

  function makeBillboardTexture(title, sub, accentHex, darkBg) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const g = c.getContext('2d');

    g.fillStyle = darkBg || '#0d132b';
    g.fillRect(0, 0, 512, 256);

    g.fillStyle = accentHex || '#00f0ff';
    g.globalAlpha = 0.24;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(190, 0);
    g.lineTo(95, 256);
    g.lineTo(0, 256);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;

    g.strokeStyle = accentHex || '#00f0ff';
    g.lineWidth = 12;
    g.strokeRect(10, 10, 492, 236);
    g.strokeStyle = '#070a14';
    g.lineWidth = 4;
    g.strokeRect(20, 20, 472, 216);

    g.fillStyle = '#ffffff';
    g.font = '900 72px "Hiragino Sans", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = accentHex || '#00f0ff';
    g.shadowBlur = 18;
    g.fillText(title, 256, 114);

    g.shadowBlur = 0;
    g.fillStyle = accentHex || '#00f0ff';
    g.font = '900 28px sans-serif';
    g.fillText(sub || 'SHIBUYA', 256, 196);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makeKanjiBadgeSprite(kanji, hexColor) {
    const c = document.createElement('canvas');
    c.width = 160;
    c.height = 160;
    const g = c.getContext('2d');

    g.fillStyle = '#090d1e';
    g.beginPath();
    g.arc(80, 80, 62, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = hexColor || '#00f0ff';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(80, 80, 56, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#ffffff';
    g.font = '900 76px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(kanji, 80, 84);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.35, 1.35, 1);
    return sp;
  }

  function buildProtagonist3D() {
    const root = new THREE.Group();

    const legGeo = new THREE.CapsuleGeometry(0.16, 0.55, 6, 10);
    const leftLeg = makeOutlinedMesh(legGeo, 0x1e2948, {}, 1.1);
    leftLeg.position.set(-0.2, 0.52, 0);
    const rightLeg = makeOutlinedMesh(legGeo, 0x1e2948, {}, 1.1);
    rightLeg.position.set(0.2, 0.52, 0);
    root.add(leftLeg, rightLeg);

    const bootGeo = new THREE.BoxGeometry(0.26, 0.22, 0.42);
    const lBoot = makeOutlinedMesh(bootGeo, 0x00f0ff, { emissive: 0x004d5c, emissiveIntensity: 0.45 }, 1.1);
    lBoot.position.set(0, -0.36, 0.06);
    leftLeg.add(lBoot);
    const rBoot = makeOutlinedMesh(bootGeo, 0x00f0ff, { emissive: 0x004d5c, emissiveIntensity: 0.45 }, 1.1);
    rBoot.position.set(0, -0.36, 0.06);
    rightLeg.add(rBoot);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.15, 0);
    root.add(torsoGroup);

    const jacket = makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.44, 0.88, 10), 0x263566, {}, 1.08);
    torsoGroup.add(jacket);

    // Glowing Cyan Tech Belt & Collar
    const belt = makeOutlinedMesh(new THREE.CylinderGeometry(0.41, 0.43, 0.12, 10), 0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 0.5 }, 1.09);
    belt.position.y = -0.34;
    torsoGroup.add(belt);

    const collar = makeOutlinedMesh(new THREE.TorusGeometry(0.32, 0.075, 8, 16), 0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 0.6 }, 1.12);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.42;
    torsoGroup.add(collar);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0);
    torsoGroup.add(headGroup);

    const head = makeOutlinedMesh(new THREE.SphereGeometry(0.3, 14, 12), 0xffdfc4, {}, 1.08);
    headGroup.add(head);

    const hairCap = makeOutlinedMesh(new THREE.SphereGeometry(0.33, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), 0x161b33, {}, 1.08);
    hairCap.position.y = 0.04;
    headGroup.add(hairCap);

    for (let i = 0; i < 6; i++) {
      const spike = makeOutlinedMesh(new THREE.ConeGeometry(0.11, 0.36, 6), 0x1b2242, {}, 1.1);
      const ang = -0.95 + i * 0.38;
      spike.position.set(Math.sin(ang) * 0.24, 0.25, -0.14 - Math.cos(ang) * 0.14);
      spike.rotation.set(-0.7, 0, -ang * 0.6);
      headGroup.add(spike);
    }

    const hpL = makeOutlinedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), 0xff2a7a, { emissive: 0xff2a7a, emissiveIntensity: 0.55 }, 1.12);
    hpL.rotation.z = Math.PI / 2;
    hpL.position.set(-0.31, 0.02, 0);
    const hpR = hpL.clone();
    hpR.position.x = 0.31;
    headGroup.add(hpL, hpR);

    const scarfSegs = [];
    for (let i = 0; i < 3; i++) {
      const seg = makeOutlinedMesh(
        new THREE.BoxGeometry(0.24 - i * 0.04, 0.07, 0.48),
        0xff2a7a,
        { emissive: 0xff2a7a, emissiveIntensity: 0.4 },
        1.12
      );
      seg.position.set(0, 0.32 - i * 0.12, -0.35 - i * 0.42);
      torsoGroup.add(seg);
      scarfSegs.push(seg);
    }

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.45, 0.25, 0.1);
    torsoGroup.add(weaponPivot);

    const armR = makeOutlinedMesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), 0x263566, {}, 1.1);
    armR.position.set(0, -0.15, 0.12);
    armR.rotation.x = 0.6;
    weaponPivot.add(armR);

    const katanaGroup = new THREE.Group();
    katanaGroup.position.set(0, -0.25, 0.38);
    katanaGroup.rotation.x = 0.35;
    weaponPivot.add(katanaGroup);

    const hilt = makeOutlinedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), 0x111827, {}, 1.15);
    katanaGroup.add(hilt);

    const guard = makeOutlinedMesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), 0xffd53d, { emissive: 0xffa600, emissiveIntensity: 0.45 }, 1.15);
    guard.position.y = 0.2;
    katanaGroup.add(guard);

    const bladeMat = toonMat(0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 0.9 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.62, 0.12), bladeMat);
    addOutline(blade, 1.12, 0x070a14);
    blade.position.y = 1.02;
    katanaGroup.add(blade);

    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });
    const slashArc = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 2.5, 22, 1, -Math.PI * 0.65, Math.PI * 1.3),
      slashArcMat
    );
    slashArc.rotation.x = -Math.PI / 2;
    slashArc.position.set(0, 1.2, 0.4);
    root.add(slashArc);

    const armL = makeOutlinedMesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), 0x263566, {}, 1.1);
    armL.position.set(-0.44, 0.08, 0.05);
    torsoGroup.add(armL);

    const drone = new THREE.Group();
    drone.position.set(-0.95, 2.05, -0.35);
    const droneBody = makeOutlinedMesh(new THREE.OctahedronGeometry(0.22, 1), 0xf8fafc, {}, 1.12);
    const droneEye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    droneEye.position.z = 0.16;
    const droneRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16), new THREE.MeshBasicMaterial({ color: 0x00f0ff }));
    droneRing.rotation.x = Math.PI / 2;
    drone.add(droneBody, droneEye, droneRing);
    root.add(drone);

    return {
      root, leftLeg, rightLeg, torsoGroup, weaponPivot,
      bladeMat, slashArc, slashArcMat, scarfSegs, drone
    };
  }

  function buildMojibake3D(weakEl) {
    const group = new THREE.Group();

    const body = makeOutlinedMesh(new THREE.DodecahedronGeometry(0.75, 0), 0x261745, { emissive: 0x1a0b2e, emissiveIntensity: 0.45 }, 1.1);
    body.position.y = 1.28;
    group.add(body);

    // Floating Shadow Claws
    const clawGeo = new THREE.ConeGeometry(0.18, 0.62, 5);
    const cL = makeOutlinedMesh(clawGeo, 0x1c1136, { emissive: weakEl.color, emissiveIntensity: 0.25 }, 1.12);
    cL.position.set(-1.05, 1.15, 0.25);
    cL.rotation.set(0.8, 0, 0.4);
    const cR = makeOutlinedMesh(clawGeo, 0x1c1136, { emissive: weakEl.color, emissiveIntensity: 0.25 }, 1.12);
    cR.position.set(1.05, 1.15, 0.25);
    cR.rotation.set(0.8, 0, -0.4);
    group.add(cL, cR);

    const hornGeo = new THREE.ConeGeometry(0.16, 0.68, 6);
    const hL = makeOutlinedMesh(hornGeo, weakEl.color, { emissive: weakEl.color, emissiveIntensity: 0.55 }, 1.12);
    hL.position.set(-0.36, 2.02, 0.1);
    hL.rotation.z = 0.35;
    const hR = makeOutlinedMesh(hornGeo, weakEl.color, { emissive: weakEl.color, emissiveIntensity: 0.55 }, 1.12);
    hR.position.set(0.36, 2.02, 0.1);
    hR.rotation.z = -0.35;
    group.add(hL, hR);

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xff2a7a });
    const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.08), eyeMat);
    eyeL.position.set(-0.24, 1.4, 0.68);
    eyeL.rotation.z = -0.2;
    const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.08), eyeMat);
    eyeR.position.set(0.24, 1.4, 0.68);
    eyeR.rotation.z = 0.2;
    group.add(eyeL, eyeR);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.06, 6, 18),
      new THREE.MeshBasicMaterial({ color: weakEl.color })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.1;
    group.add(ring);

    const badge = makeKanjiBadgeSprite(weakEl.kanji, weakEl.hex);
    badge.position.set(0, 3.05, 0);
    group.add(badge);

    return { group, body, ring, badge };
  }

  // Upgraded Towering Cel-Shaded Boss: METRO OVERLORD
  function buildBoss3D() {
    const group = new THREE.Group();

    const core = makeOutlinedMesh(new THREE.OctahedronGeometry(2.35, 1), 0x241447, { emissive: 0x5c1054, emissiveIntensity: 0.65 }, 1.07);
    core.position.y = 4.4;
    group.add(core);

    const heart = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.1, 0),
      new THREE.MeshBasicMaterial({ color: 0xff2a7a })
    );
    heart.position.set(0, 4.4, 1.85);
    group.add(heart);

    // Glowing Energy Halo Behind Boss
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.16, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    halo.position.set(0, 5.2, -1.4);
    group.add(halo);

    const helm = makeOutlinedMesh(new THREE.CylinderGeometry(1.25, 1.55, 1.5, 8), 0x182142, {}, 1.08);
    helm.position.y = 6.8;
    group.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 0.4), new THREE.MeshBasicMaterial({ color: 0xff2a7a }));
    visor.position.set(0, 6.75, 1.25);
    group.add(visor);

    const bHornGeo = new THREE.ConeGeometry(0.36, 2.2, 6);
    const bhL = makeOutlinedMesh(bHornGeo, 0xffd53d, { emissive: 0xff9100, emissiveIntensity: 0.65 }, 1.1);
    bhL.position.set(-1.25, 7.9, 0.1);
    bhL.rotation.z = 0.45;
    const bhR = makeOutlinedMesh(bHornGeo, 0xffd53d, { emissive: 0xff9100, emissiveIntensity: 0.65 }, 1.1);
    bhR.position.set(1.25, 7.9, 0.1);
    bhR.rotation.z = -0.45;
    group.add(bhL, bhR);

    const pGeo = new THREE.BoxGeometry(1.7, 2.2, 1.4);
    const pL = makeOutlinedMesh(pGeo, 0x2f235c, { emissive: 0xff2a7a, emissiveIntensity: 0.35 }, 1.08);
    pL.position.set(-3.3, 5.0, 0);
    pL.rotation.z = 0.24;
    const pR = makeOutlinedMesh(pGeo, 0x2f235c, { emissive: 0xff2a7a, emissiveIntensity: 0.35 }, 1.08);
    pR.position.set(3.3, 5.0, 0);
    pR.rotation.z = -0.24;
    group.add(pL, pR);

    // 4 Orbiting 3D Corrupted Shibuya Subway Signs
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 4.6;
    group.add(orbitGroup);

    const signTexts = ['渋谷', '禁止', '危険', '運休'];
    const signColors = ['#00f0ff', '#ff2a7a', '#ffd53d', '#ff4d4d'];
    signTexts.forEach((txt, idx) => {
      const tex = makeBillboardTexture(txt, 'METRO ERROR', signColors[idx], '#140c24');
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.28, 0.2), mat);
      addOutline(sign, 1.08, 0x070a14);
      const ang = (idx / 4) * Math.PI * 2 + 0.4;
      sign.position.set(Math.cos(ang) * 4.8, Math.sin(ang * 2) * 0.7, Math.sin(ang) * 4.8);
      sign.lookAt(0, 0, 12);
      orbitGroup.add(sign);
    });

    return { group, core, heart, halo, orbitGroup, pL, pR };
  }

  // Upgraded Ramen Stall + Steaming Bowls + Noren Curtain + Warm Light + Taisho NPC
  function buildRamenShop3D() {
    const g = new THREE.Group();

    const counter = makeOutlinedMesh(new THREE.BoxGeometry(5.0, 1.2, 1.7), 0x9c5221, {}, 1.04);
    counter.position.set(0, 0.6, 0);
    g.add(counter);

    // Ramen Bowls on Counter
    for (let bx of [-1.1, 0.9]) {
      const bowl = makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.18, 0.22, 12), 0xff2a4a, {}, 1.1);
      bowl.position.set(bx, 1.32, 0.35);
      const soup = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      soup.rotation.x = -Math.PI / 2;
      soup.position.set(bx, 1.44, 0.35);
      g.add(bowl, soup);
    }

    const roof = makeOutlinedMesh(new THREE.BoxGeometry(5.6, 0.48, 2.6), 0x2b1d3d, {}, 1.04);
    roof.position.set(0, 3.25, 0);
    g.add(roof);

    // Noren Curtain with [麺]
    const norenTex = makeBillboardTexture('麺  一蘭', 'RAMEN', '#ffd53d', '#8c1d2e');
    const noren = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.78), new THREE.MeshBasicMaterial({ map: norenTex, side: THREE.DoubleSide }));
    noren.position.set(0, 2.75, 1.12);
    g.add(noren);

    // Glowing Red Chochin Lanterns
    for (let x of [-2.2, 2.2]) {
      const lantern = makeOutlinedMesh(new THREE.SphereGeometry(0.34, 10, 8), 0xff3b3b, { emissive: 0xff2a2a, emissiveIntensity: 0.85 }, 1.1);
      lantern.scale.set(0.85, 1.28, 0.85);
      lantern.position.set(x, 2.5, 1.05);
      g.add(lantern);
    }

    // Warm Amber Interior Light
    const warm = new THREE.PointLight(0xffaa44, 2.5, 12);
    warm.position.set(0, 2.6, 0.6);
    g.add(warm);

    // Taisho NPC
    const body = makeOutlinedMesh(new THREE.CylinderGeometry(0.36, 0.44, 1.0, 10), 0x1b2856, {}, 1.08);
    body.position.set(0, 1.6, -0.35);
    const head = makeOutlinedMesh(new THREE.SphereGeometry(0.34, 12, 10), 0xffd5b5, {}, 1.08);
    head.position.set(0, 2.34, -0.35);
    const hachimaki = makeOutlinedMesh(new THREE.TorusGeometry(0.35, 0.065, 6, 14), 0xffffff, {}, 1.1);
    hachimaki.rotation.x = Math.PI / 2;
    hachimaki.position.set(0, 2.48, -0.35);
    // Friendly Eyes
    const eyeM = new THREE.MeshBasicMaterial({ color: 0x090c18 });
    const eL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.05), eyeM);
    eL.position.set(-0.11, 2.34, -0.02);
    const eR = eL.clone();
    eR.position.x = 0.11;
    g.add(body, head, hachimaki, eL, eR);

    return g;
  }

  // Upgraded Detailed 1st-Person Cel-Shaded Cyber Gauntlet
  function buildGauntlet3D() {
    const g = new THREE.Group();

    const forearm = makeOutlinedMesh(new THREE.BoxGeometry(0.24, 0.21, 0.72), 0x1e2c59, {}, 1.08);
    g.add(forearm);

    // Layered Cyber Armor Plate
    const plate = makeOutlinedMesh(new THREE.BoxGeometry(0.28, 0.08, 0.44), 0x304480, {}, 1.08);
    plate.position.set(0, 0.12, -0.05);
    g.add(plate);

    // Glowing Cyan Energy Conduit Strip
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.04, 0.56),
      new THREE.MeshBasicMaterial({ color: 0x00f0ff })
    );
    strip.position.set(0, 0.17, -0.08);
    g.add(strip);

    // Emitter Halo Ring
    const ring = makeOutlinedMesh(new THREE.TorusGeometry(0.16, 0.036, 8, 18), 0x00f0ff, { emissive: 0x00f0ff, emissiveIntensity: 0.95 }, 1.12);
    ring.position.set(0, 0.03, -0.44);
    g.add(ring);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: 0xff2a7a })
    );
    core.position.set(0, 0.03, -0.48);
    g.add(core);

    return { group: g, ring, core };
  }

  // Cel-Shaded Japanese Vending Machine Prop
  function buildVendingMachine3D(accentColor) {
    const g = new THREE.Group();
    const body = makeOutlinedMesh(new THREE.BoxGeometry(1.4, 2.4, 0.9), 0x2a3663, {}, 1.06);
    body.position.y = 1.2;
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.2),
      new THREE.MeshBasicMaterial({ color: accentColor || 0x00f0ff })
    );
    screen.position.set(0, 1.55, 0.47);
    g.add(body, screen);
    return g;
  }

  window.KotobaToon = {
    getToonGradient,
    toonMat,
    addOutline,
    makeOutlinedMesh,
    createAnimeSkyDome,
    createScrambleGroundTexture,
    makeBillboardTexture,
    makeKanjiBadgeSprite,
    buildProtagonist3D,
    buildMojibake3D,
    buildBoss3D,
    buildRamenShop3D,
    buildGauntlet3D,
    buildVendingMachine3D
  };
})();
