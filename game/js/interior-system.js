(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let currentShop = null;
  let indoorNpcs = [];
  let indoorLabelLayer = null;
  let exitMatPos = { x: 0, z: 5.5 };
  let wallGroups = null;

  function makeFloorTexture(theme) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const g = c.getContext('2d');

    if (theme === 'ryokan') {
      // Authentic woven Japanese tatami mats!
      g.fillStyle = '#c9d99a';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = 'rgba(120, 140, 70, 0.25)';
      g.lineWidth = 2;
      for (let y = 0; y < 512; y += 6) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke();
      }
      g.strokeStyle = '#3a5a40';
      g.lineWidth = 10;
      g.strokeRect(8, 8, 240, 160);
      g.strokeRect(264, 8, 240, 160);
      g.strokeRect(8, 176, 240, 160);
      g.strokeRect(264, 176, 240, 160);
      g.strokeRect(8, 344, 240, 160);
      g.strokeRect(264, 344, 240, 160);
    } else if (theme === 'shop') {
      // Cute boutique pastel checkerboard tiles
      for (let r = 0; r < 8; r++) {
        for (let col = 0; col < 8; col++) {
          g.fillStyle = (r + col) % 2 === 0 ? '#fff9ef' : '#fce8ef';
          g.fillRect(col * 64, r * 64, 64, 64);
        }
      }
    } else if (theme === 'office' || theme === 'lobby') {
      // Warm cream terrazzo / modern office tiles
      g.fillStyle = '#f3efe6';
      g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#ddd5c7';
      g.lineWidth = 2;
      for (let i = 0; i <= 512; i += 64) {
        g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.stroke();
        g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke();
      }
    } else {
      // Cozy warm honey wood planks (ramen, cafe, hideout)
      g.fillStyle = '#deb887';
      g.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 32) {
        g.fillStyle = (y / 32) % 2 === 0 ? '#d9ae78' : '#e4be8d';
        g.fillRect(0, y, 512, 30);
        g.fillStyle = '#b08452';
        g.fillRect(0, y + 30, 512, 2);
      }
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    return tex;
  }

  function makeShopBannerTex(shop) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 140;
    const g = c.getContext('2d');
    g.fillStyle = '#fffdf7';
    g.fillRect(0, 0, 512, 140);
    g.fillStyle = shop.accentHex || '#e63946';
    g.fillRect(0, 0, 512, 18);
    g.fillRect(0, 122, 512, 18);
    g.strokeStyle = '#3b2f2f';
    g.lineWidth = 8;
    g.strokeRect(4, 4, 504, 132);
    g.fillStyle = '#2d2424';
    g.font = '900 44px "Hiragino Sans", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`${shop.icon || ''} ${shop.nameJa}`, 256, 60);
    g.fillStyle = shop.accentHex || '#e63946';
    g.font = '800 20px sans-serif';
    g.fillText(`いらっしゃいませ · ${shop.nameKo}`, 256, 102);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function buildPottedPlant(x, z, scale) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.scale.setScalar(scale || 1);
    g.add(Toon.makeContactShadow(0.55, 0.5));
    const pot = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.24, 0.55, 8), 0xd97757, {}, 1.06);
    pot.position.y = 0.28;
    const leaf = Toon.makeOutlinedMesh(new THREE.DodecahedronGeometry(0.55, 1), 0x52b788, {}, 1.06);
    leaf.position.y = 0.95;
    g.add(pot, leaf);
    return g;
  }

  function buildIndoorNpcModel(cfg, completed) {
    const root = new THREE.Group();
    root.position.set(cfg.ix || 0, 0, cfg.iz || -2);
    root.rotation.y = cfg.iyaw || 0;
    root.add(Toon.makeContactShadow(0.55, 0.7));

    const isSeated = cfg.pose === 'sit';
    const outfitMat = Toon.toonMat(cfg.outfit || 0x38bdf8);
    const skinMat = Toon.toonMat(0xffe1c6);
    const darkMat = Toon.toonMat(0x2d2424);

    const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.68, 8), Toon.toonMat(0x4a5568));
    if (isSeated) {
      legs.rotation.x = Math.PI / 2.2;
      legs.position.set(0, 0.48, 0.22);
    } else {
      legs.position.y = 0.34;
    }
    root.add(legs);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = isSeated ? 0.88 : 1.04;
    root.add(bodyGroup);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.82, 9), outfitMat);
    Toon.addOutline(torso, 1.06, 0x2d2424);
    bodyGroup.add(torso);

    const armGeo = new THREE.CapsuleGeometry(0.085, 0.32, 4, 6);
    const armL = new THREE.Mesh(armGeo, outfitMat);
    armL.position.set(-0.34, 0.08, 0);
    const armR = new THREE.Mesh(armGeo, outfitMat);
    armR.position.set(0.34, 0.08, 0);
    bodyGroup.add(armL, armR);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.3, 12, 10), skinMat);
    Toon.addOutline(head, 1.07, 0x2d2424);
    head.position.y = 0.68;
    bodyGroup.add(head);

    const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.044, 6, 6), darkMat);
    eyeL.position.set(-0.1, 0.72, 0.27);
    const eyeR = eyeL.clone(); eyeR.position.x = 0.1;
    const blushMat = new THREE.MeshBasicMaterial({ color: 0xff8fab });
    const blushL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), blushMat);
    blushL.position.set(-0.16, 0.65, 0.25);
    const blushR = blushL.clone(); blushR.position.x = 0.16;
    bodyGroup.add(eyeL, eyeR, blushL, blushR);

    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.325, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      Toon.toonMat(cfg.type === 'anime' ? (cfg.outfit || 0x3b2f2f) : 0x3d2c2e)
    );
    hair.position.set(0, 0.72, -0.02);
    hair.rotation.x = -0.32;
    bodyGroup.add(hair);

    if (cfg.hat === 'chef') {
      const chef = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.36, 10), Toon.toonMat(0xfffdf7));
      chef.position.y = 1.08;
      bodyGroup.add(chef);
    } else if (cfg.hat === 'cap') {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.14, 10), darkMat);
      cap.position.y = 0.96;
      bodyGroup.add(cap);
    } else if (cfg.hat === 'beret') {
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 0.14, 10), Toon.toonMat(0xff5c8a));
      beret.position.set(0.05, 0.98, 0);
      beret.rotation.z = -0.2;
      bodyGroup.add(beret);
    }

    const col = completed ? 0x40c057 : (cfg.type === 'anime' ? 0xff5c8a : 0xffb703);
    const ringMat = new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide, transparent: true, opacity: 0.65 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.72, 0.9, 20), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    root.add(ring);

    const gemMat = new THREE.MeshBasicMaterial({ color: col });
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), gemMat);
    gem.position.y = 2.52;
    root.add(gem);

    return { root, bodyGroup, armR, ringMat, gem, gemMat, baseY: isSeated ? 0.88 : 1.04, isSeated };
  }

  function populateThemeFurniture(group, shop) {
    const theme = shop.theme || 'shop';
    const accent = new THREE.Color(shop.accentHex || '#ff8fab').getHex();
    const woodMat = Toon.toonMat(0xb07d52);
    const woodDark = Toon.toonMat(0x7f5539);
    const whiteMat = Toon.toonMat(0xfffdf7);
    const accentMat = Toon.toonMat(accent);

    if (theme === 'ramen') {
      // L-shaped wooden Ramen Counter + Stools + Steaming Bowls + Red Noren + Chochin Lanterns!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(9.6, 1.05, 1.25), 0xb07d52, {}, 1.03);
      counter.position.set(0, 0.52, -2.55);
      group.add(counter);

      // 5 Red Ramen Stools along front of counter
      for (const sx of [-3.4, -1.7, 0, 1.7, 3.4]) {
        const stool = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.28, 0.62, 10), 0xe63946, {}, 1.06);
        stool.position.set(sx, 0.31, -1.35);
        group.add(stool);
      }
      // Ramen bowls on counter
      for (const bx of [-3.2, -0.4, 3.0]) {
        const bowl = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.14, 0.2, 10), 0xe63946, {}, 1.08);
        bowl.position.set(bx, 1.15, -2.35);
        group.add(bowl);
      }
      // Kitchen back shelf & pots
      const shelf = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.2, 1.2, 0.9), 0x8d6346, {}, 1.03);
      shelf.position.set(0, 0.6, -6.1);
      group.add(shelf);
      // Hanging noren & glowing lanterns
      for (const nx of [-2.4, -0.8, 0.8, 2.4]) {
        const noren = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 0.06), accentMat);
        noren.position.set(nx, 3.6, -2.55);
        group.add(noren);
      }
      for (const lx of [-4.4, 4.4]) {
        const lnt = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
        lnt.scale.set(0.85, 1.3, 0.85);
        lnt.position.set(lx, 3.6, -2.55);
        group.add(lnt);
      }
      group.add(buildPottedPlant(-7.2, 4.6, 1.1), buildPottedPlant(7.2, 4.6, 1.1));
    } else if (theme === 'office') {
      // Hikarie Modern Office: Back Executive Desk + 4 Work Desks + Central Meeting Table + Whiteboard!
      const deskCoords = [
        [0, -3.5, 3.4, 1.1],
        [-5.2, -1.6, 2.4, 1.0],
        [5.2, -1.6, 2.4, 1.0],
        [-4.8, 2.4, 2.4, 1.0],
        [4.8, 2.4, 2.4, 1.0]
      ];
      deskCoords.forEach(([dx, dz, dw, dd]) => {
        const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(dw, 0.85, dd), 0xf5efe6, {}, 1.03);
        desk.position.set(dx, 0.43, dz);
        const mon = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 0.5, 0.08), 0x334155, {}, 1.06);
        mon.position.set(dx, 1.18, dz - 0.12);
        const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.4), new THREE.MeshBasicMaterial({ color: 0x90e0ef }));
        screen.position.set(dx, 1.18, dz - 0.07);
        group.add(desk, mon, screen);
      });
      // Central glass/wood conference table
      const conf = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.4, 0.8, 1.8), 0xd4a373, {}, 1.03);
      conf.position.set(0, 0.4, 1.55);
      group.add(conf);
      // Whiteboard on left wall
      const wb = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.14, 1.7, 3.2), 0xffffff, {}, 1.04);
      wb.position.set(-8.6, 2.4, -1.5);
      group.add(wb);
      group.add(buildPottedPlant(-7.4, -5.5, 1.25), buildPottedPlant(7.4, -5.5, 1.25));
    } else if (theme === 'cafe') {
      // Cozy Cafe / Salon: Espresso Bar Counter + 4 Round Wooden Cafe Tables with Chairs & Coffee Cups!
      const bar = Toon.makeOutlinedMesh(new THREE.BoxGeometry(8.0, 1.05, 1.2), 0x9c6644, {}, 1.03);
      bar.position.set(0, 0.52, -2.9);
      const pastryCase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.85), new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.75 }));
      pastryCase.position.set(-2.2, 1.4, -2.9);
      group.add(bar, pastryCase);

      const tbls = [[-4.6, 0.2], [4.6, 0.2], [-4.2, 3.6], [4.2, 3.6]];
      tbls.forEach(([tx, tz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.78, 8), woodDark);
        leg.position.set(tx, 0.39, tz);
        const top = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.85, 0.85, 0.1, 14), 0xfff8eb, {}, 1.04);
        top.position.set(tx, 0.8, tz);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.18, 8), whiteMat);
        cup.position.set(tx + 0.22, 0.94, tz - 0.12);
        const ch = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.65, 0.55, 0.65), accent, {}, 1.05);
        ch.position.set(tx, 0.28, tz - 1.05);
        group.add(leg, top, cup, ch);
      });
      group.add(buildPottedPlant(-7.5, -5.4, 1.2), buildPottedPlant(7.5, -5.4, 1.2));
    } else if (theme === 'ryokan') {
      // Traditional Japanese Sakura Ryokan: Flanking Shoji Screens (leaving center banner clear!) + Low Chabudai Tea Tables + Zabuton + Sakura Bonsai!
      for (const sx of [-5.8, 5.8]) {
        const shoji = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.4, 2.5, 0.12), 0xfffdf2, {}, 1.02);
        shoji.position.set(sx, 1.35, -6.58);
        const barH = new THREE.Mesh(new THREE.BoxGeometry(3.42, 0.08, 0.16), woodDark);
        barH.position.set(sx, 1.35, -6.54);
        const barV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.52, 0.16), woodDark);
        barV.position.set(sx, 1.35, -6.54);
        group.add(shoji, barH, barV);
      }
      for (const tx of [-4.2, 0, 4.2]) {
        const tbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.9, 0.38, 1.4), 0x7f5539, {}, 1.04);
        tbl.position.set(tx, 0.19, tx === 0 ? -2.2 : 1.2);
        const pot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), Toon.toonMat(0x52b788));
        pot.position.set(tx, 0.5, tx === 0 ? -2.2 : 1.2);
        const zabu = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.85, 0.1, 0.85), 0xbe185d, {}, 1.05);
        zabu.position.set(tx, 0.05, (tx === 0 ? -2.2 : 1.2) - 1.0);
        group.add(tbl, pot, zabu);
      }
      // Sakura Bonsai Tree in alcove
      const bonsai = buildPottedPlant(-7.0, -5.2, 1.45);
      bonsai.children[2].material = Toon.toonMat(0xffb7c5);
      group.add(bonsai);
    } else if (theme === 'hideout') {
      // Manga Cafe & Dojo Hideout: Colorful Manga Bookshelves + Reading Tables + Lanterns!
      const shelfCols = [0xff8fab, 0x38bdf8, 0xffd166, 0x74c69d, 0xc084fc];
      for (let i = 0; i < 4; i++) {
        const sx = -6.0 + i * 4.0;
        const caseMesh = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 2.8, 0.65), 0x8d6346, {}, 1.03);
        caseMesh.position.set(sx, 1.4, -6.2);
        group.add(caseMesh);
        for (let r = 0; r < 3; r++) {
          const books = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.42, 0.45), Toon.toonMat(shelfCols[(i + r) % shelfCols.length]));
          books.position.set(sx, 0.7 + r * 0.8, -6.05);
          group.add(books);
        }
      }
      for (const [tx, tz] of [[-5.2, -1.2], [5.2, -1.2], [0, 1.8]]) {
        const tbl = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.2, 0.55, 1.3), 0xb07d52, {}, 1.04);
        tbl.position.set(tx, 0.28, tz);
        group.add(tbl);
      }
      group.add(buildPottedPlant(-7.4, 4.4, 1.15), buildPottedPlant(7.4, 4.4, 1.15));
    } else if (theme === 'lobby') {
      // Hotel / Clinic / Bank / Station Office Reception Desk + Waiting Sofas!
      const desk = Toon.makeOutlinedMesh(new THREE.BoxGeometry(7.2, 1.12, 1.25), 0xf5efe6, {}, 1.03);
      desk.position.set(0, 0.56, -2.85);
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(7.35, 0.14, 1.35), accentMat);
      topTrim.position.set(0, 1.16, -2.85);
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
      bell.position.set(1.4, 1.28, -2.45);
      group.add(desk, topTrim, bell);

      for (const sx of [-5.2, 5.2]) {
        const sofa = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 0.75, 1.05), accent, {}, 1.04);
        sofa.position.set(sx, 0.38, 1.6);
        const back = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 0.75, 0.28), accent, {}, 1.04);
        back.position.set(sx, 0.85, 1.15);
        group.add(sofa, back);
      }
      group.add(buildPottedPlant(-7.4, -5.2, 1.3), buildPottedPlant(7.4, -5.2, 1.3));
    } else {
      // Boutique / Department Store / Pharmacy / Electronics / Cinema Shop!
      const counter = Toon.makeOutlinedMesh(new THREE.BoxGeometry(6.8, 1.05, 1.15), 0xfff8eb, {}, 1.03);
      counter.position.set(0, 0.52, -2.9);
      const reg = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.75, 0.52, 0.6), 0x334155, {}, 1.06);
      reg.position.set(1.8, 1.3, -2.8);
      group.add(counter, reg);

      const rackCols = [accent, 0xffd166, 0x74c69d, 0x90e0ef];
      const racks = [[-6.0, -1.2], [6.0, -1.2], [-6.0, 2.4], [6.0, 2.4]];
      racks.forEach(([rx, rz], idx) => {
        const rack = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.4, 1.35, 0.9), 0xfffdf7, {}, 1.04);
        rack.position.set(rx, 0.68, rz);
        const goods = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.9, 0.45, 0.6), rackCols[idx % rackCols.length], {}, 1.05);
        goods.position.set(rx, 1.52, rz);
        group.add(rack, goods);
      });
      group.add(buildPottedPlant(-7.4, -5.4, 1.15), buildPottedPlant(7.4, -5.4, 1.15));
    }
  }

  function buildInterior(interiorGroup, fxLayer, shop, allNpcs, study) {
    while (interiorGroup.children.length > 0) interiorGroup.remove(interiorGroup.children[0]);
    if (indoorLabelLayer && indoorLabelLayer.parentNode) indoorLabelLayer.parentNode.removeChild(indoorLabelLayer);

    currentShop = shop;
    const W = 18;
    const D = 14;
    const H = 5.4;

    // 1) Warm Floor
    const floorTex = makeFloorTexture(shop.theme);
    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshToonMaterial({ map: floorTex, gradientMap: Toon.getToonGradient() })
    );
    floor.rotation.x = -Math.PI / 2;
    interiorGroup.add(floor);

    // 2) Smart Cutaway Cozy Walls (auto-hide whichever wall is between camera and room!)
    const wallMat = Toon.toonMat(0xfff8eb);
    const trimMat = Toon.toonMat(new THREE.Color(shop.accentHex || '#ff8fab').getHex());

    const backWallGroup = new THREE.Group();
    const leftWallGroup = new THREE.Group();
    const rightWallGroup = new THREE.Group();

    const backWall = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, H, 0.4), wallMat);
    backWall.position.set(0, H / 2, -D / 2);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, D), wallMat);
    leftWall.position.set(-W / 2, H / 2, 0);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, D), wallMat);
    rightWall.position.set(W / 2, H / 2, 0);

    const topTrimB = new THREE.Mesh(new THREE.BoxGeometry(W + 0.7, 0.25, 0.5), trimMat);
    topTrimB.position.set(0, H + 0.1, -D / 2);
    const topTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, D), trimMat);
    topTrimL.position.set(-W / 2, H + 0.1, 0);
    const topTrimR = topTrimL.clone(); topTrimR.position.x = W / 2;

    // Shop interior welcome banner on back wall!
    const bannerTex = makeShopBannerTex(shop);
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.75), new THREE.MeshBasicMaterial({ map: bannerTex }));
    banner.position.set(0, 3.65, -D / 2 + 0.24);

    // Sunlit side windows showing blue spring sky!
    const winMat = new THREE.MeshBasicMaterial({ color: 0xb8e8ff });
    for (const wx of [-5.8, 5.8]) {
      const win = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.8), winMat);
      win.position.set(wx, 3.3, -D / 2 + 0.23);
      backWallGroup.add(win);
    }

    backWallGroup.add(backWall, topTrimB, banner);
    leftWallGroup.add(leftWall, topTrimL);
    rightWallGroup.add(rightWall, topTrimR);
    wallGroups = { back: backWallGroup, left: leftWallGroup, right: rightWallGroup };

    // Warm indoor lights
    const roomLight = new THREE.PointLight(0xfff3d6, 1.3, 28);
    roomLight.position.set(0, 4.8, 0);
    interiorGroup.add(backWallGroup, leftWallGroup, rightWallGroup, roomLight);

    // 3) Theme-specific handcrafted 3D furniture!
    populateThemeFurniture(interiorGroup, shop);

    // 4) Glowing Front Exit Mat (🚪 나가기)
    exitMatPos = { x: 0, z: 5.5 };
    const exitMat = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 1.5),
      new THREE.MeshBasicMaterial({ color: 0x40c057, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    exitMat.rotation.x = -Math.PI / 2;
    exitMat.position.set(exitMatPos.x, 0.05, exitMatPos.z);
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.35, 24),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(exitMatPos.x, 0.07, exitMatPos.z);
    interiorGroup.add(exitMat, exitRing);

    // 5) Spawn this shop's indoor voiced NPCs + floating cream speech bubbles!
    indoorLabelLayer = document.createElement('div');
    indoorLabelLayer.id = 'indoor-label-layer';
    indoorLabelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(indoorLabelLayer);

    const exitLabel = document.createElement('div');
    exitLabel.className = 'world-marker';
    exitLabel.textContent = '🚪 나가기 (시부야 거리)';
    indoorLabelLayer.appendChild(exitLabel);

    const shopNpcs = (allNpcs || []).filter((n) => n.shopId === shop.id);
    indoorNpcs = shopNpcs.map((cfg, idx) => {
      const done = study && study.profile && study.profile.completed && (
        cfg.type === 'keigo'
          ? (study.profile.completed.keigo || []).includes(cfg.refId)
          : (study.profile.completed.quotes || []).includes(cfg.refId)
      );
      const model = buildIndoorNpcModel(cfg, done);
      interiorGroup.add(model.root);

      const labelEl = document.createElement('div');
      labelEl.className = `world-marker npc-bubble ${cfg.type === 'anime' ? 'anime' : 'keigo'}${done ? ' done' : ''}`;
      labelEl.innerHTML = `<span class="nb-ico">${cfg.icon || '💬'}</span><span class="nb-name">${done ? '✓ ' : '🎙️ '}${cfg.name}</span><span class="nb-title">${cfg.title}</span>`;
      indoorLabelLayer.appendChild(labelEl);

      return { ...cfg, x: cfg.ix || 0, z: cfg.iz || -2, completed: done, phase: idx * 0.8, model, labelEl };
    });

    indoorLabelLayer._exitLabel = exitLabel;
    return { spawnPos: { x: 0, z: 3.9 }, npcs: indoorNpcs };
  }

  function resolveInteriorCollision(nx, nz) {
    return {
      x: Math.max(-7.8, Math.min(7.8, nx)),
      z: Math.max(-5.6, Math.min(5.9, nz))
    };
  }

  function refreshIndoorCompletion(study) {
    for (const n of indoorNpcs) {
      const done = study && study.profile && study.profile.completed && (
        n.type === 'keigo'
          ? (study.profile.completed.keigo || []).includes(n.refId)
          : (study.profile.completed.quotes || []).includes(n.refId)
      );
      if (done !== n.completed) {
        n.completed = done;
        const col = done ? 0x40c057 : (n.type === 'anime' ? 0xff5c8a : 0xffb703);
        n.model.ringMat.color.setHex(col);
        n.model.gemMat.color.setHex(col);
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-ico">${n.icon || '💬'}</span><span class="nb-name">${done ? '✓ ' : '🎙️ '}${n.name}</span><span class="nb-title">${n.title}</span>`;
      }
    }
  }

  function updateInterior(dt, time, player, projectToScreen, hideLabels) {
    let nearestNpc = null;
    let bestD = 3.8;

    for (const n of indoorNpcs) {
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const dist = Math.hypot(dx, dz);

      n.model.bodyGroup.position.y = n.model.baseY + Math.sin(time * 2.5 + n.phase) * 0.03;
      n.model.gem.rotation.y += dt * 2.4;
      n.model.gem.position.y = 2.52 + Math.sin(time * 3.0 + n.phase) * 0.09;

      if (!n.model.isSeated && dist < 5.5) {
        n.model.armR.rotation.z = 2.2 + Math.sin(time * 8 + n.phase) * 0.3;
        const targetYaw = Math.atan2(dx, dz);
        let diff = targetYaw - n.model.root.rotation.y;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.model.root.rotation.y += diff * Math.min(1, dt * 6);
      } else if (!n.model.isSeated) {
        n.model.armR.rotation.z *= 0.88;
      }

      if (dist < bestD) { bestD = dist; nearestNpc = n; }

      if (!hideLabels) {
        const p = projectToScreen(new THREE.Vector3(n.x, 2.95, n.z));
        if (p.visible) {
          n.labelEl.style.display = 'flex';
          n.labelEl.style.left = p.x + 'px';
          n.labelEl.style.top = p.y + 'px';
        } else n.labelEl.style.display = 'none';
      } else {
        n.labelEl.style.display = 'none';
      }
    }

    const exitDist = Math.hypot(player.x - exitMatPos.x, player.z - exitMatPos.z);
    if (indoorLabelLayer && indoorLabelLayer._exitLabel) {
      if (!hideLabels) {
        const ep = projectToScreen(new THREE.Vector3(exitMatPos.x, 0.8, exitMatPos.z));
        if (ep.visible) {
          indoorLabelLayer._exitLabel.style.display = 'block';
          indoorLabelLayer._exitLabel.style.left = ep.x + 'px';
          indoorLabelLayer._exitLabel.style.top = ep.y + 'px';
        } else indoorLabelLayer._exitLabel.style.display = 'none';
      } else {
        indoorLabelLayer._exitLabel.style.display = 'none';
      }
    }

    return {
      nearestNpc,
      nearExit: exitDist < 2.2
    };
  }

  function hideLabels() {
    if (!indoorLabelLayer) return;
    indoorLabelLayer.style.display = 'none';
  }

  function showLabels() {
    if (!indoorLabelLayer) return;
    indoorLabelLayer.style.display = 'block';
  }

  function updateWallCutaway(camPos) {
    if (!wallGroups || !camPos) return;
    wallGroups.left.visible = camPos.x > -7.8;
    wallGroups.right.visible = camPos.x < 7.8;
    wallGroups.back.visible = camPos.z > -5.8;
  }

  function clearInterior(interiorGroup) {
    while (interiorGroup.children.length > 0) interiorGroup.remove(interiorGroup.children[0]);
    if (indoorLabelLayer && indoorLabelLayer.parentNode) {
      indoorLabelLayer.parentNode.removeChild(indoorLabelLayer);
      indoorLabelLayer = null;
    }
    indoorNpcs = [];
    currentShop = null;
    wallGroups = null;
  }

  window.ShibuyaInteriors = {
    buildInterior,
    resolveInteriorCollision,
    refreshIndoorCompletion,
    updateInterior,
    updateWallCutaway,
    hideLabels,
    showLabels,
    clearInterior,
    getCurrentShop: () => currentShop,
    getIndoorNpcs: () => indoorNpcs
  };
})();
