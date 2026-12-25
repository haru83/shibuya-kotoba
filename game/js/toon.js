(function () {
  const THREE = window.THREE;

  let cachedGradient = null;
  function getToonGradient() {
    if (cachedGradient) return cachedGradient;
    const data = new Uint8Array([
      150, 146, 138, 255,
      198, 194, 184, 255,
      238, 235, 226, 255,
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

  let cachedShadowTex = null;
  function getContactShadowTexture() {
    if (cachedShadowTex) return cachedShadowTex;
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grad = g.createRadialGradient(32, 32, 4, 32, 32, 30);
    grad.addColorStop(0, 'rgba(73, 58, 39, 0.34)');
    grad.addColorStop(0.6, 'rgba(73, 58, 39, 0.18)');
    grad.addColorStop(1, 'rgba(73, 58, 39, 0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
    cachedShadowTex = new THREE.CanvasTexture(c);
    return cachedShadowTex;
  }

  const sharedShadowGeo = new THREE.PlaneGeometry(1, 1);
  const shadowMatCache = {};
  function makeContactShadow(radius, opacity) {
    const op = opacity !== undefined ? opacity : 0.85;
    const key = String(Math.round(op * 100));
    if (!shadowMatCache[key]) {
      shadowMatCache[key] = new THREE.MeshBasicMaterial({
        map: getContactShadowTexture(),
        transparent: true,
        opacity: op,
        depthWrite: false
      });
    }
    const m = new THREE.Mesh(sharedShadowGeo, shadowMatCache[key]);
    m.rotation.x = -Math.PI / 2;
    m.scale.set(radius * 2, radius * 2, 1);
    m.position.y = 0.04;
    return m;
  }

  function createBuildingFacadeTexture(wallHex, accentHex, winHex, isNight) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const g = c.getContext('2d');

    // Warm wall base
    g.fillStyle = wallHex || '#f6efe4';
    g.fillRect(0, 0, 256, 256);

    // Subtle horizontal floor bands / Japanese tile lines
    g.fillStyle = 'rgba(80, 68, 60, 0.07)';
    for (let y = 0; y < 256; y += 32) {
      g.fillRect(0, y, 256, 3);
    }

    // Accent architectural trim stripe
    g.fillStyle = accentHex || '#e8a7b8';
    g.fillRect(0, 0, 256, 8);
    g.fillRect(0, 128, 256, 5);

    // Crisp cozy window grid (4 cols x 4 rows)
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 4; col++) {
        const wx = 14 + col * 60;
        const wy = 18 + row * 60;
        const ww = 38;
        const wh = 34;

        // Window frame
        g.fillStyle = isNight ? '#2b444a' : '#fffdf7';
        g.fillRect(wx - 3, wy - 3, ww + 6, wh + 6);

        // Window glass
        const lit = isNight && ((row + col) % 3 !== 0);
        g.fillStyle = lit ? '#f4cf7a' : (winHex || '#9fcddd');
        g.fillRect(wx, wy, ww, wh);

        // Diagonal sunlit reflection highlight
        if (!isNight) {
          g.fillStyle = 'rgba(255, 255, 255, 0.28)';
          g.beginPath();
          g.moveTo(wx, wy);
          g.lineTo(wx + 18, wy);
          g.lineTo(wx, wy + 22);
          g.closePath();
          g.fill();
        }

        // Window mullion + flower-box sill
        g.fillStyle = isNight ? '#20343a' : '#cbb995';
        g.fillRect(wx + ww / 2 - 1, wy, 2, wh);
        g.fillRect(wx - 4, wy + wh + 2, ww + 8, 4);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(0.085, 0.085);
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
    const k = colorHex || 0x3d342c;
    if (!outlineMatCache[k]) {
      outlineMatCache[k] = new THREE.MeshBasicMaterial({
        color: k,
        side: THREE.BackSide
      });
    }
    return outlineMatCache[k];
  }

  function addOutline(mesh, scaleFactor, colorHex) {
    const s = scaleFactor || 1.045;
    const out = new THREE.Mesh(mesh.geometry, getOutlineMat(colorHex));
    out.scale.setScalar(s);
    mesh.add(out);
    return out;
  }

  function makeOutlinedMesh(geo, color, opts, outlineScale) {
    const m = new THREE.Mesh(geo, toonMat(color, opts));
    addOutline(m, outlineScale || 1.045, opts && opts.outlineColor);
    return m;
  }

  function createSkyTexture(mode) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, 512);

    if (mode === 'night') {
      grad.addColorStop(0.0, '#16262d');
      grad.addColorStop(0.32, '#20343a');
      grad.addColorStop(0.55, '#2b444a');
      grad.addColorStop(0.72, '#4a4a52');
      grad.addColorStop(1.0, '#20343a');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = 'rgba(255,247,232,0.72)';
      for (let i = 0; i < 90; i++) {
        g.beginPath();
        g.arc((i * 83) % 512, 24 + (i * 47) % 190, i % 3 === 0 ? 1.6 : 0.95, 0, Math.PI * 2);
        g.fill();
      }
      // Clean crescent moon placed mid-sky (away from sphere pole distortion)
      const moonGlow = g.createRadialGradient(360, 165, 8, 360, 165, 48);
      moonGlow.addColorStop(0, 'rgba(255,245,204,0.45)');
      moonGlow.addColorStop(1, 'rgba(255,245,204,0)');
      g.fillStyle = moonGlow;
      g.beginPath(); g.arc(360, 165, 48, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff5cc';
      g.beginPath(); g.arc(360, 165, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#20343a';
      g.beginPath(); g.arc(367, 161, 13, 0, Math.PI * 2); g.fill();
    } else if (mode === 'sunset') {
      grad.addColorStop(0.0, '#6f93a8');
      grad.addColorStop(0.28, '#b49aa8');
      grad.addColorStop(0.48, '#e8a58f');
      grad.addColorStop(0.64, '#f2c9a7');
      grad.addColorStop(0.78, '#f7e3c2');
      grad.addColorStop(1.0, '#d9b48f');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);
      // Warm setting sun halo
      const sun = g.createRadialGradient(360, 220, 12, 360, 220, 95);
      sun.addColorStop(0, '#fff9db');
      sun.addColorStop(0.35, 'rgba(255, 201, 138, 0.58)');
      sun.addColorStop(1, 'rgba(232, 165, 143, 0)');
      g.fillStyle = sun;
      g.beginPath(); g.arc(360, 220, 95, 0, Math.PI * 2); g.fill();
    } else {
      // Day: the horizon lands on the same colour as scene fog.
      grad.addColorStop(0.0, '#7fb8cf');
      grad.addColorStop(0.32, '#a8d3df');
      grad.addColorStop(0.56, '#cfe7ec');
      grad.addColorStop(0.74, '#fff7e8');
      grad.addColorStop(1.0, '#e6ecd8');
      g.fillStyle = grad;
      g.fillRect(0, 0, 512, 512);

      // Soft warm sunlit glow
      const sun = g.createRadialGradient(380, 140, 10, 380, 140, 95);
      sun.addColorStop(0, '#ffffff');
      sun.addColorStop(0.3, 'rgba(255, 240, 210, 0.62)');
      sun.addColorStop(1, 'rgba(255, 248, 210, 0)');
      g.fillStyle = sun;
      g.beginPath(); g.arc(380, 140, 95, 0, Math.PI * 2); g.fill();

      // Painted soft pastel horizon clouds
      g.fillStyle = 'rgba(255, 253, 247, 0.62)';
      for (let i = 0; i < 9; i++) {
        const cx = (i * 68 + 20) % 512;
        const cy = 225 + (i % 3) * 18;
        g.beginPath();
        g.arc(cx, cy, 22, 0, Math.PI * 2);
        g.arc(cx + 22, cy - 6, 26, 0, Math.PI * 2);
        g.arc(cx + 44, cy, 20, 0, Math.PI * 2);
        g.fill();
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createAnimeSkyDome() {
    const mat = new THREE.MeshBasicMaterial({ map: createSkyTexture('day'), side: THREE.BackSide, fog: false });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), mat);
    mesh.userData.setSkyMode = (mode) => {
      mat.map = createSkyTexture(mode);
      mat.needsUpdate = true;
    };
    return mesh;
  }

  function createScrambleGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 1024;
    const g = c.getContext('2d');

    g.fillStyle = '#46545a';
    g.fillRect(0, 0, 1024, 1024);

    g.fillStyle = '#a49a8c';
    const cornerSize = 310;
    g.fillRect(0, 0, cornerSize, cornerSize);
    g.fillRect(1024 - cornerSize, 0, cornerSize, cornerSize);
    g.fillRect(0, 1024 - cornerSize, cornerSize, cornerSize);
    g.fillRect(1024 - cornerSize, 1024 - cornerSize, cornerSize, cornerSize);

    g.strokeStyle = '#3d4442';
    g.lineWidth = 8;
    g.strokeRect(0, 0, cornerSize, cornerSize);
    g.strokeRect(1024 - cornerSize, 0, cornerSize, cornerSize);
    g.strokeRect(0, 1024 - cornerSize, cornerSize, cornerSize);
    g.strokeRect(1024 - cornerSize, 1024 - cornerSize, cornerSize, cornerSize);

    g.strokeStyle = '#d8c9a8';
    g.lineWidth = 5;
    g.strokeRect(12, 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(1024 - cornerSize + 12, 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(12, 1024 - cornerSize + 12, cornerSize - 24, cornerSize - 24);
    g.strokeRect(1024 - cornerSize + 12, 1024 - cornerSize + 12, cornerSize - 24, cornerSize - 24);

    const r1 = g.createRadialGradient(340, 340, 10, 340, 340, 150);
    r1.addColorStop(0, 'rgba(217, 108, 117, 0.16)');
    r1.addColorStop(1, 'rgba(217, 108, 117, 0)');
    g.fillStyle = r1;
    g.fillRect(180, 180, 320, 320);

    const r2 = g.createRadialGradient(690, 360, 10, 690, 360, 155);
    r2.addColorStop(0, 'rgba(159, 205, 221, 0.18)');
    r2.addColorStop(1, 'rgba(91, 157, 184, 0)');
    g.fillStyle = r2;
    g.fillRect(520, 200, 340, 340);

    g.fillStyle = '#f4f1ea';
    g.strokeStyle = '#59645f';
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

    g.fillStyle = 'rgba(233, 180, 76, 0.55)';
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

    g.fillStyle = darkBg || '#20343a';
    g.fillRect(0, 0, 512, 256);

    g.fillStyle = accentHex || '#5b9db8';
    g.globalAlpha = 0.16;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(190, 0);
    g.lineTo(95, 256);
    g.lineTo(0, 256);
    g.closePath();
    g.fill();
    g.globalAlpha = 1;

    g.strokeStyle = accentHex || '#5b9db8';
    g.lineWidth = 8;
    g.strokeRect(10, 10, 492, 236);
    g.strokeStyle = 'rgba(255, 247, 232, 0.72)';
    g.lineWidth = 2;
    g.strokeRect(20, 20, 472, 216);

    g.fillStyle = '#fff7e8';
    g.font = '800 72px "Hiragino Maru Gothic ProN", "Noto Sans JP", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = accentHex || '#5b9db8';
    g.shadowBlur = 0;
    g.fillText(title, 256, 114);

    g.shadowBlur = 0;
    g.fillStyle = accentHex || '#5b9db8';
    g.font = '800 28px "Hiragino Maru Gothic ProN", "Noto Sans JP", sans-serif';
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

    g.fillStyle = '#20343a';
    g.beginPath();
    g.arc(80, 80, 62, 0, Math.PI * 2);
    g.fill();

    g.strokeStyle = hexColor || '#5b9db8';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(80, 80, 56, 0, Math.PI * 2);
    g.stroke();

    g.fillStyle = '#fff7e8';
    g.font = '800 76px "Hiragino Maru Gothic ProN", "Noto Sans JP", sans-serif';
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
    const leftLeg = makeOutlinedMesh(legGeo, 0x40545a, {}, 1.1);
    leftLeg.position.set(-0.2, 0.52, 0);
    const rightLeg = makeOutlinedMesh(legGeo, 0x40545a, {}, 1.1);
    rightLeg.position.set(0.2, 0.52, 0);
    root.add(leftLeg, rightLeg);

    const bootGeo = new THREE.BoxGeometry(0.26, 0.22, 0.42);
    const lBoot = makeOutlinedMesh(bootGeo, 0xfff3df, {}, 1.08);
    lBoot.position.set(0, -0.36, 0.06);
    leftLeg.add(lBoot);
    const rBoot = makeOutlinedMesh(bootGeo, 0xfff3df, {}, 1.08);
    rBoot.position.set(0, -0.36, 0.06);
    rightLeg.add(rBoot);

    const torsoGroup = new THREE.Group();
    torsoGroup.position.set(0, 1.15, 0);
    root.add(torsoGroup);

    const jacket = makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.44, 0.88, 10), 0x4f7d72, {}, 1.06);
    torsoGroup.add(jacket);

    // Station-sign belt and paper collar: colour roles, not glow.
    const belt = makeOutlinedMesh(new THREE.CylinderGeometry(0.41, 0.43, 0.12, 10), 0xe9b44c, {}, 1.07);
    belt.position.y = -0.34;
    torsoGroup.add(belt);

    const collar = makeOutlinedMesh(new THREE.TorusGeometry(0.32, 0.075, 8, 16), 0xfff3df, {}, 1.08);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.42;
    torsoGroup.add(collar);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 0.72, 0);
    torsoGroup.add(headGroup);

    const head = makeOutlinedMesh(new THREE.SphereGeometry(0.3, 14, 12), 0xffdfc4, {}, 1.08);
    headGroup.add(head);

    const hairCap = makeOutlinedMesh(new THREE.SphereGeometry(0.33, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), 0x4a3528, {}, 1.08);
    hairCap.position.y = 0.04;
    headGroup.add(hairCap);

    for (let i = 0; i < 6; i++) {
      const spike = makeOutlinedMesh(new THREE.ConeGeometry(0.11, 0.36, 6), 0x5a4030, {}, 1.1);
      const ang = -0.95 + i * 0.38;
      spike.position.set(Math.sin(ang) * 0.24, 0.25, -0.14 - Math.cos(ang) * 0.14);
      spike.rotation.set(-0.7, 0, -ang * 0.6);
      headGroup.add(spike);
    }

    const hpL = makeOutlinedMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), 0xe8a7b8, {}, 1.08);
    hpL.rotation.z = Math.PI / 2;
    hpL.position.set(-0.31, 0.02, 0);
    const hpR = hpL.clone();
    hpR.position.x = 0.31;
    headGroup.add(hpL, hpR);

    const scarfSegs = [];
    for (let i = 0; i < 3; i++) {
      const seg = makeOutlinedMesh(
        new THREE.BoxGeometry(0.24 - i * 0.04, 0.07, 0.48),
        0xd95d4e,
        {},
        1.08
      );
      seg.position.set(0, 0.32 - i * 0.12, -0.35 - i * 0.42);
      torsoGroup.add(seg);
      scarfSegs.push(seg);
    }

    const weaponPivot = new THREE.Group();
    weaponPivot.position.set(0.45, 0.25, 0.1);
    torsoGroup.add(weaponPivot);

    const armR = makeOutlinedMesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), 0x4f7d72, {}, 1.08);
    armR.position.set(0, -0.15, 0.12);
    armR.rotation.x = 0.6;
    weaponPivot.add(armR);

    const katanaGroup = new THREE.Group();
    katanaGroup.position.set(0, -0.25, 0.38);
    katanaGroup.rotation.x = 0.35;
    weaponPivot.add(katanaGroup);

    const hilt = makeOutlinedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 8), 0x111827, {}, 1.15);
    katanaGroup.add(hilt);

    const guard = makeOutlinedMesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), 0xe9b44c, {}, 1.1);
    guard.position.y = 0.2;
    katanaGroup.add(guard);

    const bladeMat = toonMat(0xdfe9e6, { emissive: 0x9fcddd, emissiveIntensity: 0.18 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1.62, 0.12), bladeMat);
    addOutline(blade, 1.08, 0x3d342c);
    blade.position.y = 1.02;
    katanaGroup.add(blade);

    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0xbfe3ee,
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

    const armL = makeOutlinedMesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 8), 0x4f7d72, {}, 1.08);
    armL.position.set(-0.44, 0.08, 0.05);
    torsoGroup.add(armL);

    const drone = new THREE.Group();
    drone.position.set(-0.95, 2.05, -0.35);
    const droneBody = makeOutlinedMesh(new THREE.OctahedronGeometry(0.22, 1), 0xf8fafc, {}, 1.12);
    const droneEye = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshBasicMaterial({ color: 0x9fcddd }));
    droneEye.position.z = 0.16;
    const droneRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16), new THREE.MeshBasicMaterial({ color: 0x9fcddd }));
    droneRing.rotation.x = Math.PI / 2;
    drone.add(droneBody, droneEye, droneRing);
    drone.visible = false; // Replaced by 3D Shiba Companion (WangWang!)
    root.add(drone);
    root.add(makeContactShadow(0.75, 0.85));

    return {
      root, leftLeg, rightLeg, torsoGroup, weaponPivot, katanaGroup,
      bladeMat, slashArc, slashArcMat, scarfSegs, drone,
      // Cycle 190: parts exposed for avatar gear recolor/attach.
      headGroup, jacket, armL, armR, lBoot, rBoot
    };
  }

  // Adorable 3D Dog Companion (4 distinct Blender-sculpted breeds + 20 live-equippable 3D accessories!)
  function buildShibaCompanion3D(initialBreed) {
    const root = new THREE.Group();
    root.add(makeContactShadow(0.62, 0.85));

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 0.44;
    root.add(bodyGroup);

    // Lightweight instant fallback (hidden automatically once Blender GLB loads)
    const fallbackGroup = new THREE.Group();
    bodyGroup.add(fallbackGroup);

    const shibaOrange = 0xf4a259;
    const shibaCream = 0xfff3df;
    const fbBody = makeOutlinedMesh(new THREE.CapsuleGeometry(0.24, 0.36, 6, 10), shibaOrange, {}, 1.08);
    fbBody.rotation.x = Math.PI / 2;
    fallbackGroup.add(fbBody);

    const fbChest = makeOutlinedMesh(new THREE.SphereGeometry(0.23, 10, 8), shibaCream, {}, 1.05);
    fbChest.position.set(0, -0.04, 0.16);
    fallbackGroup.add(fbChest);

    const fbHeadGroup = new THREE.Group();
    fbHeadGroup.position.set(0, 0.24, 0.34);
    fallbackGroup.add(fbHeadGroup);

    const fbHead = makeOutlinedMesh(new THREE.SphereGeometry(0.26, 12, 10), shibaOrange, {}, 1.07);
    fbHeadGroup.add(fbHead);
    const fbMuzzle = makeOutlinedMesh(new THREE.SphereGeometry(0.14, 10, 8), shibaCream, {}, 1.05);
    fbMuzzle.position.set(0, -0.06, 0.19);
    fbMuzzle.scale.set(1.15, 0.85, 1.0);
    fbHeadGroup.add(fbMuzzle);
    const fbNose = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshBasicMaterial({ color: 0x1e1b18 }));
    fbNose.position.set(0, -0.02, 0.31);
    fbHeadGroup.add(fbNose);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1e1b18 });
    const fbEyeL = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), eyeMat);
    fbEyeL.position.set(-0.1, 0.05, 0.22);
    const fbEyeR = fbEyeL.clone();
    fbEyeR.position.x = 0.1;
    fbHeadGroup.add(fbEyeL, fbEyeR);
    const earGeo = new THREE.ConeGeometry(0.09, 0.22, 6);
    const fbEarL = makeOutlinedMesh(earGeo, shibaOrange, {}, 1.1);
    fbEarL.position.set(-0.15, 0.25, 0.0);
    fbEarL.rotation.z = 0.28;
    const fbEarR = makeOutlinedMesh(earGeo, shibaOrange, {}, 1.1);
    fbEarR.position.set(0.15, 0.25, 0.0);
    fbEarR.rotation.z = -0.28;
    fbHeadGroup.add(fbEarL, fbEarR);

    const fbTailGroup = new THREE.Group();
    fbTailGroup.position.set(0, 0.16, -0.34);
    const fbTail = makeOutlinedMesh(new THREE.TorusGeometry(0.11, 0.055, 6, 12, Math.PI * 1.45), shibaOrange, {}, 1.1);
    fbTail.rotation.y = Math.PI / 2;
    fbTail.position.y = 0.08;
    fbTailGroup.add(fbTail);
    fallbackGroup.add(fbTailGroup);

    const legGeo = new THREE.CapsuleGeometry(0.06, 0.18, 4, 8);
    const fbLegs = [];
    [[-0.13, -0.24, 0.2], [0.13, -0.24, 0.2], [-0.13, -0.24, -0.2], [0.13, -0.24, -0.2]].forEach(([lx, ly, lz]) => {
      const l = makeOutlinedMesh(legGeo, shibaCream, {}, 1.1);
      l.position.set(lx, ly, lz);
      fallbackGroup.add(l);
      fbLegs.push(l);
    });

    // Holder for the real Blender-sculpted breed GLB (offset by -0.44 so paws rest cleanly on y=0!)
    const glbMount = new THREE.Group();
    glbMount.position.y = -0.44;
    glbMount.scale.setScalar(1.15);
    bodyGroup.add(glbMount);

    const BREED_MODELS = {
      shiba: 'dog_shiba',
      poodle: 'dog_poodle',
      beagle: 'dog_beagle',
      pomeranian: 'dog_pomeranian'
    };

    const ACCESSORY_SLOTS = {
      'bandana': 'SocketHead',
      'hat-cap': 'SocketHead',
      'hachimaki': 'SocketHead',
      'hat-santa': 'SocketHead',
      'horns': 'SocketHead',
      'flower-crown': 'SocketHead',
      'halo': 'SocketHead',
      'crown': 'SocketHead',
      'bow-tie': 'SocketNeck',
      'scarf': 'SocketNeck',
      'muffler': 'SocketNeck',
      'necklace-pearl': 'SocketNeck',
      'glasses': 'SocketFace',
      'mask-fox': 'SocketFace',
      'mask-oni': 'SocketFace',
      'earring-gold': 'EARS',
      'stud-ear': 'EARS',
      'cape': 'SocketBody',
      'hakama': 'SocketBody',
      'armor-samurai': 'SocketBody'
    };

    let currentBreed = null;
    let currentItemIds = [];
    let breedToken = 0;
    let accToken = 0;
    let activeSockets = null;
    let mountedAccessories = [];

    const pet = {
      root,
      bodyGroup,
      headGroup: fbHeadGroup,
      tailGroup: fbTailGroup,
      legs: fbLegs,
      getBreed: () => currentBreed || 'shiba',
      getAccessory: () => currentItemIds[0] || null,
      getAccessories: () => currentItemIds.slice(),
      setBreed,
      setAccessory,
      setAppearance
    };

    function clearMountedAccessories() {
      mountedAccessories.forEach((obj) => {
        if (obj.parent) obj.parent.remove(obj);
      });
      mountedAccessories = [];
    }

    function applyAccessoryToSockets(itemIds) {
      clearMountedAccessories();
      const ids = (Array.isArray(itemIds) ? itemIds : [itemIds]).filter(Boolean);
      if (!ids.length || !activeSockets || !window.ShibuyaAssets) return;
      const myToken = ++accToken;
      for (const itemId of ids) {
        const slotKey = ACCESSORY_SLOTS[itemId];
        if (!slotKey) continue;
        window.ShibuyaAssets.loadAsset('acc_' + itemId).then((template) => {
          if (myToken !== accToken || !template || !activeSockets) return;
          if (slotKey === 'EARS') {
            if (activeSockets.SocketEarL) {
              const leftClone = template.clone(true);
              activeSockets.SocketEarL.add(leftClone);
              mountedAccessories.push(leftClone);
            }
            if (activeSockets.SocketEarR) {
              const rightClone = template.clone(true);
              rightClone.scale.x = -1;
              activeSockets.SocketEarR.add(rightClone);
              mountedAccessories.push(rightClone);
            }
          } else {
            const targetSocket = activeSockets[slotKey];
            if (targetSocket) {
              const accClone = template.clone(true);
              targetSocket.add(accClone);
              mountedAccessories.push(accClone);
            }
          }
        });
      }
    }

    function setBreed(breedId) {
      const normalized = BREED_MODELS[breedId] ? breedId : 'shiba';
      if (currentBreed === normalized) return false;
      currentBreed = normalized;

      // Update fallback colors immediately in case GLB is still loading or offline
      const palettes = {
        shiba:      { body: 0xf4a259, head: 0xf4a259, ear: 0xf4a259, cream: 0xfff3df },
        poodle:     { body: 0xeb9c5c, head: 0xeb9c5c, ear: 0xeb9c5c, cream: 0xfff4e0 },
        beagle:     { body: 0xfdfcf9, head: 0xb86f34, ear: 0x2c2927, cream: 0xffffff },
        pomeranian: { body: 0xfffdf8, head: 0xfffdf8, ear: 0xfffdf8, cream: 0xf2f4f8 }
      };
      const pal = palettes[normalized];
      fbBody.material.color.setHex(pal.body);
      fbHead.material.color.setHex(pal.head);
      fbEarL.material.color.setHex(pal.ear);
      fbEarR.material.color.setHex(pal.ear);
      fbTail.material.color.setHex(pal.body);
      fbChest.material.color.setHex(pal.cream);
      fbMuzzle.material.color.setHex(pal.cream);
      fbLegs.forEach((l) => l.material.color.setHex(pal.cream));

      if (!window.ShibuyaAssets) return true;
      const myToken = ++breedToken;
      window.ShibuyaAssets.loadAsset(BREED_MODELS[normalized]).then((template) => {
        if (myToken !== breedToken || !template) return;
        while (glbMount.children.length) glbMount.remove(glbMount.children[0]);
        const clone = template.clone(true);
        glbMount.add(clone);
        fallbackGroup.visible = false;

        // Discover animated rig parts and per-breed accessory sockets exported from Blender!
        const findNode = (prefix) => {
          let found = null;
          clone.traverse((c) => {
            if (!found && c.name && (c.name === prefix || c.name.startsWith(prefix + '.'))) found = c;
          });
          return found;
        };

        const glbHead = findNode('DogHead');
        const glbTail = findNode('DogTail');
        const legFL = findNode('DogLegFL');
        const legFR = findNode('DogLegFR');
        const legBL = findNode('DogLegBL');
        const legBR = findNode('DogLegBR');

        pet.headGroup = glbHead || fbHeadGroup;
        pet.tailGroup = glbTail || fbTailGroup;
        pet.legs = (legFL && legFR && legBL && legBR) ? [legFL, legFR, legBL, legBR] : fbLegs;

        activeSockets = {
          SocketHead: findNode('SocketHead'),
          SocketFace: findNode('SocketFace'),
          SocketNeck: findNode('SocketNeck'),
          SocketEarL: findNode('SocketEarL'),
          SocketEarR: findNode('SocketEarR'),
          SocketBody: findNode('SocketBody')
        };

        // Re-apply currently equipped shop accessory onto the new breed's sockets!
        applyAccessoryToSockets(currentItemIds);
      });
      return true;
    }

    function setAccessory(itemIds) {
      const normalized = (Array.isArray(itemIds) ? itemIds : [itemIds]).filter(Boolean);
      if (normalized.length === currentItemIds.length
        && normalized.every((id, i) => id === currentItemIds[i])) return false;
      currentItemIds = normalized;
      applyAccessoryToSockets(currentItemIds);
      return true;
    }

    function setAppearance(breedId, itemId) {
      const bChanged = setBreed(breedId);
      const aChanged = setAccessory(itemId);
      return bChanged || aChanged;
    }

    // Boot the player's active breed immediately (cycle 93): the
    // old hard-coded shiba downloaded dog_shiba.glb even for players
    // whose profile breed is another dog, then syncPetAppearance
    // downloaded the real one on top. setBreed loadAsset()s exactly
    // one breed model; switching breeds later loads on demand with
    // the coloured fallback showing in the meantime.
    setBreed(initialBreed || 'shiba');

    return pet;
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

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xd96c75 });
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
      new THREE.MeshBasicMaterial({ color: 0xd96c75 })
    );
    heart.position.set(0, 4.4, 1.85);
    group.add(heart);

    // Glowing Energy Halo Behind Boss
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(3.8, 0.16, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x9fcddd })
    );
    halo.position.set(0, 5.2, -1.4);
    group.add(halo);

    const helm = makeOutlinedMesh(new THREE.CylinderGeometry(1.25, 1.55, 1.5, 8), 0x182142, {}, 1.08);
    helm.position.y = 6.8;
    group.add(helm);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.38, 0.4), new THREE.MeshBasicMaterial({ color: 0xd96c75 }));
    visor.position.set(0, 6.75, 1.25);
    group.add(visor);

    const bHornGeo = new THREE.ConeGeometry(0.36, 2.2, 6);
    const bhL = makeOutlinedMesh(bHornGeo, 0xe9b44c, { emissive: 0xff9100, emissiveIntensity: 0.65 }, 1.1);
    bhL.position.set(-1.25, 7.9, 0.1);
    bhL.rotation.z = 0.45;
    const bhR = makeOutlinedMesh(bHornGeo, 0xe9b44c, { emissive: 0xff9100, emissiveIntensity: 0.65 }, 1.1);
    bhR.position.set(1.25, 7.9, 0.1);
    bhR.rotation.z = -0.45;
    group.add(bhL, bhR);

    const pGeo = new THREE.BoxGeometry(1.7, 2.2, 1.4);
    const pL = makeOutlinedMesh(pGeo, 0x2f235c, { emissive: 0xd96c75, emissiveIntensity: 0.35 }, 1.08);
    pL.position.set(-3.3, 5.0, 0);
    pL.rotation.z = 0.24;
    const pR = makeOutlinedMesh(pGeo, 0x2f235c, { emissive: 0xd96c75, emissiveIntensity: 0.35 }, 1.08);
    pR.position.set(3.3, 5.0, 0);
    pR.rotation.z = -0.24;
    group.add(pL, pR);

    // 4 Orbiting 3D Corrupted Shibuya Subway Signs
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 4.6;
    group.add(orbitGroup);

    const signTexts = ['渋谷', '禁止', '危険', '運休'];
    const signColors = ['#5b9db8', '#d96c75', '#e0aa3e', '#d95d4e'];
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
      const soup = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshBasicMaterial({ color: 0xe9b44c }));
      soup.rotation.x = -Math.PI / 2;
      soup.position.set(bx, 1.44, 0.35);
      g.add(bowl, soup);
    }

    const roof = makeOutlinedMesh(new THREE.BoxGeometry(5.6, 0.48, 2.6), 0x2b1d3d, {}, 1.04);
    roof.position.set(0, 3.25, 0);
    g.add(roof);

    // Noren Curtain with [麺]
    const norenTex = makeBillboardTexture('麺  一蘭', 'RAMEN', '#e0aa3e', '#8c1d2e');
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
      new THREE.MeshBasicMaterial({ color: 0x9fcddd })
    );
    strip.position.set(0, 0.17, -0.08);
    g.add(strip);

    // Emitter Halo Ring
    const ring = makeOutlinedMesh(new THREE.TorusGeometry(0.16, 0.036, 8, 18), 0x8fb4c2, { emissive: 0x8fb4c2, emissiveIntensity: 0.95 }, 1.12);
    ring.position.set(0, 0.03, -0.44);
    g.add(ring);

    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.1, 0),
      new THREE.MeshBasicMaterial({ color: 0xd96c75 })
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
      new THREE.MeshBasicMaterial({ color: accentColor || 0x8fb4c2 })
    );
    screen.position.set(0, 1.55, 0.47);
    g.add(body, screen);
    return g;
  }

  // --- GPU resource cleanup (cycle 7) ---
  // Dispose geometries/materials/textures under a subtree, skipping the
  // shared gradient texture and outline-material cache. Three.js dispose
  // only releases GPU allocations, so shared GLTF clone resources simply
  // re-upload if rendered again.
  function disposeTree(root) {
    if (!root || !root.traverse) return;
    const seen = new Set();
    const sharedMats = new Set(Object.values(outlineMatCache));
    const kill = (res) => {
      if (!res || seen.has(res) || typeof res.dispose !== 'function') return;
      seen.add(res);
      try { res.dispose(); } catch (e) { /* already gone */ }
    };
    root.traverse((obj) => {
      if (obj.geometry) kill(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : (obj.material ? [obj.material] : []);
      mats.forEach((mat) => {
        if (sharedMats.has(mat)) return;
        Object.values(mat).forEach((v) => {
          if (v && v.isTexture && v !== cachedGradient) kill(v);
        });
        kill(mat);
      });
      if (obj.isInstancedMesh && obj.dispose) kill(obj);
    });
  }

  // Cycle 245: per-frame decay factors (limb settle 0.85, loot-orb
  // friction 0.92, ...) were tuned at 60fps but applied once per
  // rendered frame, so on a 120Hz phone limbs settled and orbs
  // stopped twice as fast and at 30fps everything drifted twice as
  // far. Convert a keep-factor tuned at 60fps to the actual frame
  // time: keep^(dt*60). Identity at 60fps, split frames land in the
  // same place, garbage inputs decay nothing.
  function decayFactor(keepPerFrameAt60, dtSec) {
    const keep = Number(keepPerFrameAt60);
    const dt = Number(dtSec);
    if (!Number.isFinite(keep) || !Number.isFinite(dt) || dt <= 0) return 1;
    if (keep <= 0) return 0;
    if (keep >= 1) return 1;
    return Math.pow(keep, dt * 60);
  }

  // Cycle 246: rate smoothing Math.min(1, dt*k) is only a first-order
  // approximation: after 0.5s at k=8 the remaining gap was 0.0094 at
  // 30fps but 0.016 at 120Hz, so NPC turns, mob separation, orb hover
  // and vehicle heading all settled at different speeds per device.
  // Exact conversion preserving the 60fps feel: the per-frame factor
  // at 60fps is k/60, so after dt it is 1-(1-k/60)^(dt*60). Split
  // frames land identically; garbage inputs move nothing.
  function rateDampFactor(ratePerSec, dtSec) {
    const rate = Number(ratePerSec);
    const dt = Number(dtSec);
    if (!Number.isFinite(rate) || !Number.isFinite(dt) || dt <= 0) return 0;
    if (rate <= 0) return 0;
    if (rate >= 60) return 1;
    return 1 - Math.pow(1 - rate / 60, dt * 60);
  }


  // Cycle 349 (G2 NPC life): village NPCs all shared one bob/head/wave
  // idle while Shibuya NPCs had role activities. This pure pose helper
  // gives every village NPC a deterministic, role-aware activity using
  // only the existing instanced arm/head parts (zero new draw calls).
  // Activities: bow, serve, read, photo, chat, stretch.
  function villageNpcActivityKind(index, role) {
    const r = String(role || '');
    const i = Math.abs(Math.floor(Number(index) || 0));
    if (/관광객|사진|여행자|유학생/.test(r)) return i % 2 ? 'chat' : 'photo';
    if (/낚시|어부|조각가/.test(r)) return 'serve'; // hands-on road work
    if (/요리|셰프|타코야키|라멘|시장|상인|판매|점원|주인|직원|오카미|안내원/.test(r)) {
      return i % 2 ? 'bow' : 'serve';
    }
    if (/선생|무녀|어르신|시인|작가|학생|등대지기|순례자/.test(r)) return i % 2 ? 'chat' : 'read';
    return ['bow', 'serve', 'read', 'photo', 'chat', 'stretch'][i % 6];
  }

  function villageNpcActivityPose(index, role, time, phase, attending) {
    const kind = villageNpcActivityKind(index, role);
    const t = (Number(time) || 0) + (Number(phase) || 0) * 1.37;
    const pulse = (period, from, to) => {
      const u = (((t % period) + period) % period) / period;
      if (u < from || u > to) return 0;
      return Math.sin(((u - from) / (to - from)) * Math.PI);
    };
    const pose = {
      kind, armLx: 0.08, armLz: 0.14, armRx: 0.08, armRz: -0.14,
      headX: 0, headY: Math.sin(t * 0.55) * 0.2, bob: 0
    };
    if (kind === 'bow') {
      const bow = pulse(7, 0.55, 0.9);
      pose.armLx = -0.45 - bow * 0.25; pose.armRx = -0.45 - bow * 0.25;
      pose.armLz = 0.28; pose.armRz = -0.28;
      pose.headX = 0.12 + bow * 0.42; pose.headY *= 0.35;
      pose.bob = -bow * 0.035;
    } else if (kind === 'serve') {
      pose.armLx = -0.72; pose.armLz = 0.34;
      pose.armRx = -0.9 + Math.sin(t * 3.2) * 0.24;
      pose.armRz = -0.3 + Math.cos(t * 3.2) * 0.24;
      pose.headX = 0.3; pose.headY = Math.sin(t * 0.7) * 0.24;
    } else if (kind === 'read') {
      pose.armLx = -0.9; pose.armRx = -0.9;
      pose.armLz = 0.34; pose.armRz = -0.34;
      pose.headX = 0.44; pose.headY = Math.sin(t * 0.8) * 0.13;
      pose.armRx -= pulse(6.5, 0.85, 1) * 0.5;
    } else if (kind === 'photo') {
      const shot = pulse(7.5, 0.3, 0.75);
      pose.armLx = -0.35 - shot * 1.2; pose.armRx = -0.35 - shot * 1.2;
      pose.armLz = 0.3; pose.armRz = -0.3;
      pose.headX = 0.14 - shot * 0.18;
      pose.headY = Math.sin(t * 0.45) * 0.38;
    } else if (kind === 'chat') {
      const g = Math.sin(t * 2.3);
      pose.armLx = -0.35 - Math.max(0, g) * 0.55;
      pose.armRx = -0.35 - Math.max(0, -g) * 0.55;
      pose.armLz = 0.42; pose.armRz = -0.42;
      pose.headY = Math.sin(t * 1.15) * 0.3;
      pose.bob = Math.abs(Math.sin(t * 4.6)) * 0.018;
    } else { // stretch / look around
      const stretch = pulse(11, 0.78, 1);
      pose.armLx = -0.2 - stretch * 2.2; pose.armRx = -0.2 - stretch * 2.2;
      pose.armLz = 0.45; pose.armRz = -0.45;
      pose.headX = -stretch * 0.22;
      pose.headY = Math.sin(t * 0.4) * 0.45;
    }
    if (attending) {
      // Greeting wave wins on the right arm; the activity remains
      // readable in the left arm and head instead of snapping to idle.
      pose.armRx = 0.08;
      pose.armRz = -1.95 + Math.sin(t * 6.5) * 0.3;
      pose.headY *= 0.25;
    }
    return pose;
  }


  // Cycle 366 (G2 NPC life): village pedestrians had no arms at all and
  // fixed heads (only legs swung), unlike Shibuya pedestrians with habits.
  // Pure walk pose: deterministic habit per pedestrian (swing / phone /
  // coffee / bag / call / photo), arm swing opposite the legs, head look
  // around, and a small bob. Villages add one instanced arm pool each.
  function pedestrianWalkPose(index, time, phase, swing) {
    const i = Math.abs(Math.floor(Number(index) || 0));
    const t = (Number.isFinite(Number(time)) ? Number(time) : 0)
      + (Number.isFinite(Number(phase)) ? Number(phase) : 0);
    const sw = Number.isFinite(Number(swing)) ? Number(swing) : 0;
    const kind = ['swing', 'phone', 'coffee', 'bag', 'call', 'photo'][i % 6];
    const pose = {
      kind,
      armLx: -sw * 0.9, armLz: 0.14,
      armRx: sw * 0.9, armRz: -0.14,
      headX: Math.sin(t * 3.1) * 0.04,
      headY: Math.sin(t * 0.5) * 0.3,
      bob: Math.abs(Math.sin(t * 6.2)) * 0.035
    };
    if (kind === 'phone') {
      pose.armRx = -1.0; pose.armRz = -0.3;
      pose.headX = 0.42; pose.headY *= 0.3;
    } else if (kind === 'call') {
      pose.armRx = -2.3; pose.armRz = -0.5;
      pose.headX = 0.08; pose.headY = Math.sin(t * 0.9) * 0.18;
    } else if (kind === 'coffee') {
      const sip = Math.pow(Math.max(0, Math.sin(t * 0.55)), 6);
      pose.armRx = -0.55 - sip * 1.15; pose.armRz = -0.25;
      pose.headX = 0.08 - sip * 0.3;
    } else if (kind === 'bag') {
      pose.armRx = sw * 0.25; pose.armRz = -0.3;
    } else if (kind === 'photo') {
      const u = (((t % 8) + 8) % 8) / 8;
      const shot = (u > 0.35 && u < 0.7)
        ? Math.sin(((u - 0.35) / 0.35) * Math.PI) : 0;
      pose.armLx = -sw * 0.9 * (1 - shot) - shot * 1.55;
      pose.armRx = sw * 0.9 * (1 - shot) - shot * 1.55;
      pose.armLz = 0.14 + shot * 0.16;
      pose.armRz = -0.14 - shot * 0.16;
      pose.headX = pose.headX * (1 - shot) - shot * 0.05;
      pose.headY *= (1 - shot * 0.8);
    }
    return pose;
  }


  // Cycle 487 (user feedback): village monster NPCs (tanuki, shisa,
  // kitsune, nekomata, manekineko, crab, kijimuna, snow crab) were
  // human-shaped with only a monster name. Each now gets a species
  // form built from extra slots in the EXISTING instanced NPC pools
  // (leg/torso/arm/hair geometries), so draw calls do not grow.
  // The bulky body/head parts enclose the human silhouette; ears,
  // snout, tail, claws, mane etc. read as the creature.
  // Part: {pool, color, pos:[x,y,z], rot:[rx,ry,rz], scale:[sx,sy,sz]}
  // pos y is absolute height, forward is +z.
  function monsterNpcFormPlan(kind) {
    const P = (pool, color, x, y, z, rx, ry, rz, sx, sy, sz) => ({
      pool, color, pos: [x, y, z], rot: [rx || 0, ry || 0, rz || 0],
      scale: [sx === undefined ? 1 : sx, sy === undefined ? 1 : sy, sz === undefined ? 1 : sz]
    });
    const DARK = 0x1c1917, CREAM = 0xfff7e6;
    const body = (c, sx, sy, sz, y) => P('torso', c, 0, y === undefined ? 0.62 : y, 0, 0, 0, 0, sx, sy, sz);
    const head = (c, s, y, z) => P('hair', c, 0, y === undefined ? 1.42 : y, z || 0, 0, 0, 0, s, s, s);
    const belly = (c) => P('hair', c, 0, 0.58, 0.34, 0.5, 0, 0, 1.35, 1.6, 1.1);
    const eyes = (c, x, y, z, s) => [
      P('hair', c, -x, y, z, 0, 0, 0, s, s * 1.35, s),
      P('hair', c, x, y, z, 0, 0, 0, s, s * 1.35, s)
    ];
    const ears = (c, x, y, sy, inner) => {
      const out = [
        P('torso', c, -x, y, 0, 0, 0, 0.32, 0.5, sy, 0.34),
        P('torso', c, x, y, 0, 0, 0, -0.32, 0.5, sy, 0.34)
      ];
      if (inner) out.push(
        P('torso', inner, -x, y - 0.04, 0.1, 0, 0, 0.32, 0.28, sy * 0.62, 0.2),
        P('torso', inner, x, y - 0.04, 0.1, 0, 0, -0.32, 0.28, sy * 0.62, 0.2));
      return out;
    };
    const feet = (c, x, z) => [
      P('leg', c, -x, 0.13, z, Math.PI / 2, 0, 0, 1.9, 0.75, 1.9),
      P('leg', c, x, 0.13, z, Math.PI / 2, 0, 0, 1.9, 0.75, 1.9)
    ];
    const snout = (c, y, z, sx, sy) => P('torso', c, 0, y, z, Math.PI / 2, 0, 0, sx, sy, sx);
    const nose = (y, z, s) => P('hair', DARK, 0, y, z, 0, 0, 0, s, s * 0.8, s);

    if (kind === 'tanuki') {
      const fur = 0x8a5a33, dark = 0x4a3220;
      return [
        body(fur, 2.5, 1.55, 2.2), belly(CREAM), head(fur, 2.0),
        ...ears(dark, 0.36, 1.86, 0.5, 0xd6a97c),
        P('hair', dark, -0.23, 1.52, 0.46, 0, 0.3, 0, 0.72, 0.55, 0.45),
        P('hair', dark, 0.23, 1.52, 0.46, 0, -0.3, 0, 0.72, 0.55, 0.45),
        ...eyes(0xffffff, 0.23, 1.54, 0.6, 0.17),
        snout(CREAM, 1.3, 0.5, 0.62, 0.55), nose(1.38, 0.78, 0.3),
        ...feet(dark, 0.32, 0.42),
        P('arm', dark, 0, 0.42, -0.62, 1.0, 0, 0, 2.7, 2.3, 2.7),
        P('hair', CREAM, 0, 0.78, -0.95, 0, 0, 0, 1.15, 1.15, 1.15)
      ];
    }
    if (kind === 'kitsune') {
      const fur = 0xe07b24;
      return [
        body(fur, 2.1, 1.55, 1.9), belly(CREAM), head(fur, 1.9),
        ...ears(fur, 0.34, 1.94, 0.85, DARK),
        ...eyes(DARK, 0.22, 1.56, 0.56, 0.2),
        snout(CREAM, 1.32, 0.55, 0.5, 0.95), nose(1.4, 0.98, 0.26),
        ...feet(DARK, 0.28, 0.4),
        P('arm', fur, 0, 0.55, -0.7, 0.85, 0, 0, 3.1, 3.0, 3.1),
        P('hair', CREAM, 0, 1.12, -1.12, 0, 0, 0, 1.35, 1.5, 1.35)
      ];
    }
    if (kind === 'nekomata') {
      const fur = 0x3f4652;
      return [
        body(fur, 2.2, 1.55, 2.0), belly(0xe8e4da), head(fur, 1.95),
        ...ears(fur, 0.35, 1.92, 0.7, 0xf2a7bb),
        ...eyes(0xfacc15, 0.22, 1.56, 0.57, 0.21),
        snout(0xe8e4da, 1.32, 0.5, 0.52, 0.5), nose(1.4, 0.76, 0.24),
        P('torso', 0xdc2626, 0, 1.14, 0, 0, 0, 0, 1.55, 0.22, 1.55),
        P('hair', 0xfacc15, 0, 1.06, 0.5, 0, 0, 0, 0.34, 0.34, 0.2),
        ...feet(DARK, 0.3, 0.42),
        P('arm', fur, -0.34, 0.85, -0.62, 0.55, 0, 0.35, 1.7, 2.6, 1.7),
        P('arm', fur, 0.34, 0.85, -0.62, 0.55, 0, -0.35, 1.7, 2.6, 1.7),
        P('hair', 0xe8e4da, -0.62, 1.62, -0.85, 0, 0, 0, 0.62, 0.62, 0.62),
        P('hair', 0xe8e4da, 0.62, 1.62, -0.85, 0, 0, 0, 0.62, 0.62, 0.62)
      ];
    }
    if (kind === 'manekineko') {
      const fur = 0xffffff;
      return [
        body(fur, 2.35, 1.55, 2.1), belly(0xfff1f2), head(fur, 2.0),
        ...ears(fur, 0.36, 1.9, 0.62, 0xf9a8d4),
        ...eyes(DARK, 0.23, 1.58, 0.58, 0.2),
        snout(0xfff1f2, 1.34, 0.5, 0.55, 0.5), nose(1.42, 0.76, 0.22),
        P('torso', 0xdc2626, 0, 1.14, 0, 0, 0, 0, 1.6, 0.24, 1.6),
        P('hair', 0xfacc15, 0, 1.05, 0.52, 0, 0, 0, 0.36, 0.36, 0.2),
        P('torso', 0xf59e0b, -0.42, 0.72, 0.52, Math.PI / 2, 0, 0, 0.95, 0.2, 0.95),
        ...feet(0xf9a8d4, 0.32, 0.44),
        P('arm', fur, 0.72, 1.62, 0.1, 0, 0, -0.18, 1.9, 2.0, 1.9),
        P('hair', 0xf9a8d4, 0.82, 2.12, 0.14, 0, 0, 0, 0.72, 0.85, 0.5),
        P('arm', fur, 0, 0.4, -0.6, 1.05, 0, 0.4, 1.8, 2.0, 1.8)
      ];
    }
    if (kind === 'crab' || kind === 'snowcrab') {
      const snow = kind === 'snowcrab';
      const shell = snow ? 0xeaf6ff : 0xd93a26;
      const deep = snow ? 0xbfe3f7 : 0xa8231a;
      const parts = [
        P('torso', deep, 0, 0.48, 0, 0, 0, 0, 3.3, 0.95, 2.3),
        P('hair', shell, 0, 0.66, 0, 0, 0, 0, 3.7, 2.0, 2.7),
        P('hair', snow ? 0xffffff : 0xf6c177, 0, 0.78, 0.62, 0.45, 0, 0, 1.7, 1.1, 1.0)
      ];
      for (const sgn of [-1, 1]) {
        parts.push(
          P('leg', deep, sgn * 0.3, 1.28, 0.42, -0.35, 0, sgn * -0.18, 0.85, 0.85, 0.85),
          P('hair', DARK, sgn * 0.36, 1.62, 0.55, 0, 0, 0, 0.42, 0.5, 0.42),
          P('hair', 0xffffff, sgn * 0.36, 1.7, 0.68, 0, 0, 0, 0.18, 0.18, 0.18),
          P('arm', shell, sgn * 0.92, 0.62, 0.42, 0, 0, sgn * -0.85, 2.0, 1.7, 2.0),
          P('hair', shell, sgn * 1.22, 1.0, 0.55, 0, 0, 0, 1.55, 1.45, 1.55),
          P('torso', deep, sgn * 1.3, 1.42, 0.62, 0.35, 0, sgn * -0.45, 0.62, 0.62, 0.5),
          P('torso', deep, sgn * 1.02, 1.4, 0.62, 0.35, 0, sgn * 0.5, 0.55, 0.55, 0.45)
        );
        for (let k = 0; k < 3; k++) {
          parts.push(P('arm', deep, sgn * (0.95 + k * 0.12), 0.3, 0.25 - k * 0.42,
            0, sgn * (0.5 - k * 0.45), sgn * -1.15, 1.35, 1.9, 1.35));
        }
      }
      return parts;
    }
    if (kind === 'shisa') {
      const fur = 0xd98a4b, mane = 0xb45309;
      const parts = [
        body(fur, 2.45, 1.5, 2.15), belly(CREAM),
        head(0xf0c08a, 1.85, 1.44, 0.08),
        ...ears(mane, 0.42, 1.86, 0.45, 0xf0c08a),
        ...eyes(DARK, 0.24, 1.62, 0.62, 0.24),
        P('torso', mane, -0.24, 1.78, 0.55, 0, 0, 0.5, 0.34, 0.3, 0.24),
        P('torso', mane, 0.24, 1.78, 0.55, 0, 0, -0.5, 0.34, 0.3, 0.24),
        snout(CREAM, 1.34, 0.58, 0.78, 0.6), nose(1.46, 0.92, 0.4),
        P('torso', 0xffffff, -0.2, 1.14, 0.78, Math.PI, 0, 0, 0.22, 0.34, 0.22),
        P('torso', 0xffffff, 0.2, 1.14, 0.78, Math.PI, 0, 0, 0.22, 0.34, 0.22),
        ...feet(mane, 0.34, 0.44),
        P('arm', fur, 0, 0.5, -0.66, 0.8, 0, 0, 1.9, 2.2, 1.9),
        P('hair', mane, 0, 1.05, -0.98, 0, 0, 0, 0.85, 0.95, 0.85)
      ];
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        parts.push(P('hair', k % 2 ? mane : 0x92400e,
          Math.sin(a) * 0.62, 1.46 + Math.cos(a) * 0.58, -0.12,
          0, 0, 0, 1.05, 1.05, 1.05));
      }
      return parts;
    }
    if (kind === 'kijimuna') {
      const hairC = 0xd92b1f, skin = 0xf2b183;
      return [
        body(0x2f7a3d, 1.75, 1.35, 1.55, 0.55),
        P('hair', hairC, 0, 1.52, -0.08, 0, 0, 0, 2.65, 2.65, 2.65),
        P('hair', skin, 0, 1.44, 0.3, 0.25, 0, 0, 1.85, 1.85, 1.5),
        ...eyes(DARK, 0.24, 1.6, 0.78, 0.24),
        nose(1.48, 0.88, 0.3),
        P('hair', 0x9a3412, 0, 1.28, 0.8, 0, 0, 0, 0.5, 0.3, 0.3),
        P('hair', 0xf59e0b, -0.48, 1.32, 0.62, 0, 0, 0, 0.4, 0.4, 0.3),
        P('hair', 0xf59e0b, 0.48, 1.32, 0.62, 0, 0, 0, 0.4, 0.4, 0.3),
        P('arm', skin, -0.62, 0.72, 0.1, 0, 0, 0.55, 1.5, 2.4, 1.5),
        P('arm', skin, 0.62, 0.72, 0.1, 0, 0, -0.55, 1.5, 2.4, 1.5),
        ...feet(skin, 0.26, 0.4)
      ];
    }
    return [];
  }

  const MONSTER_NPC_KINDS = ['tanuki', 'kitsune', 'nekomata', 'manekineko', 'crab', 'snowcrab', 'shisa', 'kijimuna'];

  function monsterNpcPoolCounts(defs) {
    const counts = { leg: 0, torso: 0, arm: 0, hair: 0 };
    for (const d of defs || []) {
      if (!d || !d.monsterForm) continue;
      for (const part of monsterNpcFormPlan(d.monsterForm)) {
        if (counts[part.pool] !== undefined) counts[part.pool]++;
      }
    }
    return counts;
  }

  // Assign extra pool slots (appended after the human slots) and paint
  // them. Pool sizes must already include monsterNpcPoolCounts(defs).
  function assignMonsterNpcParts(npcs, npcInst, counts, ColorCtor) {
    if (!npcInst || !counts) return 0;
    const next = {};
    for (const pool of Object.keys(counts)) {
      const inst = npcInst[pool];
      next[pool] = inst ? inst.count - counts[pool] : 0;
    }
    const col = ColorCtor ? new ColorCtor() : null;
    let assigned = 0;
    for (const n of npcs || []) {
      if (!n.monsterForm) continue;
      n.monsterParts = [];
      for (const part of monsterNpcFormPlan(n.monsterForm)) {
        const inst = npcInst[part.pool];
        if (!inst) continue;
        const slot = next[part.pool]++;
        if (col && inst.setColorAt) { col.setHex(part.color); inst.setColorAt(slot, col); }
        n.monsterParts.push({ pool: part.pool, slot, part });
        assigned++;
      }
    }
    return assigned;
  }

  window.KotobaToon = {
    monsterNpcFormPlan,
    monsterNpcPoolCounts,
    assignMonsterNpcParts,
    MONSTER_NPC_KINDS,
    pedestrianWalkPose,
    villageNpcActivityKind,
    villageNpcActivityPose,
    decayFactor,
    rateDampFactor,
    getToonGradient,
    disposeTree,
    toonMat,
    addOutline,
    makeOutlinedMesh,
    makeContactShadow,
    createBuildingFacadeTexture,
    createSkyTexture,
    createAnimeSkyDome,
    createScrambleGroundTexture,
    makeBillboardTexture,
    makeKanjiBadgeSprite,
    buildProtagonist3D,
    buildShibaCompanion3D,
    buildMojibake3D,
    buildBoss3D,
    buildRamenShop3D,
    buildGauntlet3D,
    buildVendingMachine3D
  };
})();
