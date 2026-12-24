// Cycle 318: Roads to Villages System (마을로 가는 길 · field:road_asakusa, field:road_kaido, field:road_okinawa_port)
// Lazy-loaded via KotobaZones + KotobaLazy ('roads' -> window.ShibuyaRoads).
// Features:
//   1. road_asakusa      — Sumida Riverbank Promenade (스미다강 강변 산책로):
//                          connects Yoyogi Outskirts <-> Asakusa (locked until 'asakusa' unlocked).
//   2. road_kaido        — Old Kaido Post-Road (도카이도·사이고쿠 옛 가도):
//                          connects Yoyogi Outskirts <-> Kyoto (gate: 'kyoto')
//                                                    <-> Osaka (gate: 'osaka')
//                                                    <-> Okinawa Port Road.
//   3. road_okinawa_port — Okinawa Harbor & Ferry Pier (오키나와 항구 길 · 부두·배·등대):
//                          connects Old Kaido & Osaka (gate: 'osaka') <-> Okinawa via Ferry Boat (gate: 'okinawa').
//   - Zero new GLB files, canvas textures <= 512px, instanced repeating props (<= 140 draw calls/zone).
//   - Pure unlock gate helper (evaluateUnlockGate) preserves existing ticket-quest unlock progression.
(function () {
  'use strict';

  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  const ROAD_IDS = Object.freeze(['road_asakusa', 'road_kaido', 'road_okinawa_port', 'road_sapporo_snow']);

  // Unlock gate definitions for every village reachable via roads.
  // Preserves existing unlockedZones quest progression and guides the player to the exact kiosk/counter.
  const UNLOCK_GATES = Object.freeze({
    asakusa: Object.freeze({
      zoneId: 'asakusa',
      townNameKo: '아사쿠사',
      questLocationKo: '시부야역 긴자선 키오스크',
      questDescKo: '전철표 사기 퀴즈',
      lockedToast: '🔒 아사쿠사 진입 잠김! 시부야역 긴자선 키오스크에서 전철표 사기 퀴즈를 완료하면 통행할 수 있어요.',
      lockedSubLabel: '잠김 · 시부야역 긴자선 키오스크 퀘스트 필요'
    }),
    kyoto: Object.freeze({
      zoneId: 'kyoto',
      townNameKo: '교토',
      questLocationKo: '시부야역 신칸센 매표기',
      questDescKo: '신칸센 표 사기 퀴즈',
      lockedToast: '🔒 교토 진입 잠김! 시부야역 신칸센 매표기에서 신칸센 표 사기 퀴즈를 완료하면 통행할 수 있어요.',
      lockedSubLabel: '잠김 · 시부야역 신칸센 매표기 퀘스트 필요'
    }),
    osaka: Object.freeze({
      zoneId: 'osaka',
      townNameKo: '오사카',
      questLocationKo: '교토역 한큐·게이한 매표기',
      questDescKo: '한큐·게이한 표 사기 퀴즈',
      lockedToast: '🔒 오사카 진입 잠김! 교토역 한큐·게이한 매표기에서 표 사기 퀴즈를 완료하면 통행할 수 있어요.',
      lockedSubLabel: '잠김 · 교토역 한큐·게이한 매표기 퀘스트 필요'
    }),
    okinawa: Object.freeze({
      zoneId: 'okinawa',
      townNameKo: '오키나와',
      questLocationKo: '오사카역 공항 카운터',
      questDescKo: '비행기 표 사기 퀴즈',
      lockedToast: '🔒 오키나와 항로 잠김! 오사카역 공항 카운터에서 비행기 표 사기 퀴즈를 완료하면 배를 타고 출항할 수 있어요.',
      lockedSubLabel: '잠김 · 오사카역 공항 카운터 퀘스트 필요'
    }),
    sapporo: Object.freeze({
      zoneId: 'sapporo',
      townNameKo: '삿포로',
      questLocationKo: '오키나와 나하 공항 카운터',
      questDescKo: '삿포로행 비행기 표 사기 퀴즈',
      lockedToast: '🔒 삿포로 눈길 관문 잠김! 오키나와 나하 공항 카운터에서 삿포로행 비행기 표 사기 퀴즈를 완료하면 통행할 수 있어요.',
      lockedSubLabel: '잠김 · 오키나와 나하 공항 카운터 퀘스트 필요'
    })
  });

  // Declarative bidirectional connection graph for roads & villages.
  const ROAD_CONNECTIONS = Object.freeze([
    { from: 'outskirts', to: 'road_asakusa', requiresUnlock: null, portalId: 'enter_road_asakusa', returnPortalId: 'road_asakusa_to_outskirts' },
    { from: 'road_asakusa', to: 'asakusa', requiresUnlock: 'asakusa', portalId: 'road_asakusa_to_asakusa', returnPortalId: 'asakusa_to_road_asakusa' },
    { from: 'outskirts', to: 'road_kaido', requiresUnlock: null, portalId: 'enter_road_kaido', returnPortalId: 'road_kaido_to_outskirts' },
    { from: 'road_kaido', to: 'kyoto', requiresUnlock: 'kyoto', portalId: 'road_kaido_to_kyoto', returnPortalId: 'kyoto_to_road_kaido' },
    { from: 'road_kaido', to: 'osaka', requiresUnlock: 'osaka', portalId: 'road_kaido_to_osaka', returnPortalId: 'osaka_to_road_kaido' },
    { from: 'road_kaido', to: 'road_okinawa_port', requiresUnlock: null, portalId: 'road_kaido_to_port', returnPortalId: 'road_port_to_kaido' },
    { from: 'osaka', to: 'road_okinawa_port', requiresUnlock: 'osaka', portalId: 'osaka_to_road_port', returnPortalId: 'road_port_to_osaka', unlockOnReturnOnly: true },
    { from: 'road_okinawa_port', to: 'okinawa', requiresUnlock: 'okinawa', portalId: 'road_port_boat_to_okinawa', returnPortalId: 'okinawa_pier_to_road_port', viaBoat: true },
    { from: 'road_kaido', to: 'road_sapporo_snow', requiresUnlock: null, portalId: 'road_kaido_to_sapporo_snow', returnPortalId: 'road_sapporo_snow_to_kaido' },
    { from: 'road_sapporo_snow', to: 'sapporo', requiresUnlock: 'sapporo', portalId: 'road_sapporo_snow_to_sapporo', returnPortalId: 'sapporo_to_road_sapporo_snow' }
  ]);

  const ROAD_BOUNDS = Object.freeze({
    road_asakusa: Object.freeze({ halfX: 48, halfZ: 68, minX: -16, maxX: 13.5, minZ: -56, maxZ: 56 }),
    road_kaido: Object.freeze({ halfX: 66, halfZ: 68, minX: -55, maxX: 55, minZ: -56, maxZ: 56 }),
    road_okinawa_port: Object.freeze({ halfX: 52, halfZ: 68, minX: -22, maxX: 22, minZ: -45.5, maxZ: 54 }),
    road_sapporo_snow: Object.freeze({ halfX: 48, halfZ: 68, minX: -16, maxX: 16, minZ: -56, maxZ: 56 })
  });

  function isZoneUnlockedInStudy(zoneId, study) {
    const S = study || (typeof window !== 'undefined' && window.KotobaStudy) || null;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked(zoneId);
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes(zoneId));
  }

  // Pure unlock gate check used by both road portals and game.js triggerInteract.
  function evaluateUnlockGate(targetZone, study) {
    const gate = UNLOCK_GATES[targetZone] || null;
    if (!gate) {
      return { allowed: true, targetZone, gate: null, message: null };
    }
    const unlocked = isZoneUnlockedInStudy(targetZone, study);
    if (unlocked) {
      return { allowed: true, targetZone, gate, message: null };
    }
    return {
      allowed: false,
      targetZone,
      gate,
      message: gate.lockedToast,
      questLocationKo: gate.questLocationKo,
      questDescKo: gate.questDescKo
    };
  }

  function spawnFor(zoneId, from) {
    if (zoneId === 'road_asakusa') {
      if (from === 'asakusa') return { x: 0, z: -45.5, yaw: 0 };
      return { x: 0, z: 45.5, yaw: Math.PI };
    }
    if (zoneId === 'road_kaido') {
      if (from === 'kyoto') return { x: 0, z: -45.5, yaw: 0 };
      if (from === 'osaka') return { x: -43.5, z: 0, yaw: Math.PI / 2 };
      if (from === 'road_okinawa_port') return { x: -37.5, z: 32, yaw: Math.PI / 2 };
      if (from === 'road_sapporo_snow') return { x: 37.5, z: -18, yaw: -Math.PI / 2 };
      return { x: 0, z: 45.5, yaw: Math.PI };
    }
    if (zoneId === 'road_okinawa_port') {
      if (from === 'okinawa') return { x: 0, z: -38.0, yaw: 0 };
      if (from === 'osaka') return { x: -10, z: 42.0, yaw: Math.PI };
      return { x: 10, z: 42.0, yaw: Math.PI };
    }
    if (zoneId === 'road_sapporo_snow') {
      if (from === 'sapporo') return { x: 0, z: -45.5, yaw: 0 };
      return { x: 0, z: 45.5, yaw: Math.PI };
    }
    return { x: 0, z: 45, yaw: Math.PI };
  }

  // Active runtime state (one road zone mounted at a time)
  let active = false;
  let activeZoneId = null;
  let activeGroupRef = null;
  let labelLayer = null;
  let labelsHidden = false;
  let minimapCanvas = null;
  let portals = [];
  let signposts = [];
  let colliders = [];
  let boxColliders = [];
  let ambientPoints = null;
  let waveInst = null;
  let ferryGroup = null;
  let lighthouseBeam = null;
  let barrierMeshes = [];
  let lastBuildStats = null;

  function ico(name) {
    return window.KotobaIcon ? window.KotobaIcon(name) : '';
  }

  function tr(text) {
    return (window.KotobaI18n && window.KotobaI18n.locale !== 'ko' && window.KotobaI18n.t)
      ? window.KotobaI18n.t(text)
      : text;
  }

  function makeLabel(className, html) {
    const el = document.createElement('div');
    el.className = className;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  function makeSignTexture(lines, bgHex, borderHex, titleColor, subColor) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex || '#fdf6e7';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = borderHex || '#7c5a3c';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 120);
    ctx.textAlign = 'center';
    ctx.fillStyle = titleColor || '#2b1f16';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(lines[0] || '', 128, 52);
    ctx.fillStyle = subColor || '#6b4c35';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(lines[1] || '', 128, 94);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePortalBadgeHtml(p, unlocked) {
    const gate = p.requiresUnlock ? UNLOCK_GATES[p.requiresUnlock] : null;
    if (gate && !unlocked) {
      return `<span class="nb-ico">${ico(p.icon || 'map')}</span><span class="nb-name">🔒 ${p.titleHtml}</span><span class="nb-title">${gate.lockedSubLabel}</span>`;
    }
    return `<span class="nb-ico">${ico(p.icon || 'map')}</span><span class="nb-name">${p.titleHtml}</span><span class="nb-title">${p.unlockedSubLabel}</span>`;
  }

  function registerPortal(spec) {
    const unlocked = !spec.requiresUnlock || isZoneUnlockedInStudy(spec.requiresUnlock);
    const gate = spec.requiresUnlock ? UNLOCK_GATES[spec.requiresUnlock] : null;
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      makePortalBadgeHtml(spec, unlocked)
    );
    const p = {
      ...spec,
      subLabel: (gate && !unlocked) ? gate.lockedSubLabel : spec.unlockedSubLabel,
      lockedMessage: gate ? gate.lockedToast : null,
      labelEl
    };
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_portal', portal: p });
      }
    });
    portals.push(p);
    return p;
  }

  function registerSignpost(spec) {
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      `<span class="nb-ico">${ico('compass')}</span><span class="nb-name">${spec.titleHtml}</span><span class="nb-title">${spec.subHtml}</span>`
    );
    const s = {
      ...spec,
      labelEl,
      onInteract: () => {
        if (window.KotobaGame && window.KotobaGame.showToast) {
          window.KotobaGame.showToast(tr(spec.toastText), 5200);
        }
      }
    };
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: s });
      }
    });
    signposts.push(s);
    return s;
  }

  function addInstancedPads(group, specs) {
    if (!specs.length) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const fillInst = new THREE.InstancedMesh(
      new THREE.CircleGeometry(2.35, 22),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
      specs.length
    );
    const ringInst = new THREE.InstancedMesh(
      new THREE.RingGeometry(2.1, 2.5, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }),
      specs.length
    );
    specs.forEach((ps, i) => {
      const py = ps.y != null ? ps.y : 0.06;
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(ps.s || 1);
      dummy.position.set(ps.x, py, ps.z);
      dummy.updateMatrix();
      fillInst.setMatrixAt(i, dummy.matrix);
      col.setHex(ps.fill);
      fillInst.setColorAt(i, col);

      dummy.position.set(ps.x, py + 0.02, ps.z);
      dummy.updateMatrix();
      ringInst.setMatrixAt(i, dummy.matrix);
      col.setHex(ps.ring);
      ringInst.setColorAt(i, col);
    });
    fillInst.instanceMatrix.needsUpdate = true;
    ringInst.instanceMatrix.needsUpdate = true;
    if (fillInst.instanceColor) fillInst.instanceColor.needsUpdate = true;
    if (ringInst.instanceColor) ringInst.instanceColor.needsUpdate = true;
    group.add(fillInst, ringInst);
  }

  function addGateArch(group, opts, grad) {
    const g = new THREE.Group();
    g.position.set(opts.x, 0, opts.z);
    g.rotation.y = opts.yaw || 0;
    const pillarMat = new THREE.MeshToonMaterial({ color: opts.pillarColor, gradientMap: grad });
    const beamMat = new THREE.MeshToonMaterial({ color: opts.beamColor, gradientMap: grad });
    const trimMat = new THREE.MeshToonMaterial({ color: opts.trimColor || 0xfde047, gradientMap: grad });

    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8), pillarMat);
    pL.position.set(-3.4, 2.6, 0);
    const pR = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 5.2, 8), pillarMat);
    pR.position.set(3.4, 2.6, 0);
    const beam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.72, 0.7), beamMat);
    beam.position.set(0, 5.2, 0);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 0.95), trimMat);
    cap.position.set(0, 5.65, 0);

    const signTex = makeSignTexture(opts.signLines, opts.signBg, opts.signBorder, opts.signTitleCol, opts.signSubCol);
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 1.85),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
    );
    signBoard.position.set(0, 4.35, 0.42);
    g.add(pL, pR, beam, cap, signBoard);

    if (opts.requiresUnlock) {
      const unlocked = isZoneUnlockedInStudy(opts.requiresUnlock);
      const barrier = new THREE.Mesh(
        new THREE.BoxGeometry(6.2, 0.22, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xe11d48 })
      );
      barrier.position.set(0, 1.25, 0);
      barrier.visible = !unlocked;
      g.add(barrier);
      barrierMeshes.push({ mesh: barrier, requiresUnlock: opts.requiresUnlock });
    }

    group.add(g);
    const cosY = Math.cos(opts.yaw || 0);
    const sinY = Math.sin(opts.yaw || 0);
    for (const sx of [-3.4, 3.4]) {
      colliders.push({
        x: opts.x + sx * cosY,
        z: opts.z - sx * sinY,
        r: 0.62
      });
    }
  }

  function addSignpostProp(group, x, z, yaw, lines, grad, colors) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const woodMat = new THREE.MeshToonMaterial({ color: (colors && colors.wood) || 0x7c5334, gradientMap: grad });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.2, 7), woodMat);
    post.position.y = 1.6;
    const signTex = makeSignTexture(
      lines,
      (colors && colors.bg) || '#fff7e6',
      (colors && colors.border) || '#7c5334',
      (colors && colors.title) || '#2d1e12',
      (colors && colors.sub) || '#854d0e'
    );
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.2, 0.16),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    board.position.set(0, 2.55, 0.1);
    g.add(post, board);
    group.add(g);
    colliders.push({ x, z, r: 0.55 });
  }

  // =========================================================================
  // 1. ROAD_ASAKUSA: Sumida Riverbank Promenade (스미다강 강변 산책로)
  // =========================================================================
  function buildAsakusaRoad(group, grad) {
    const B = ROAD_BOUNDS.road_asakusa;

    // Ground Texture (512x512)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const toPxX = (x) => ((x + B.halfX) / (B.halfX * 2)) * size;
    const toPxZ = (z) => ((z + B.halfZ) / (B.halfZ * 2)) * size;
    const scX = size / (B.halfX * 2);
    const scZ = size / (B.halfZ * 2);

    // West lush riverside lawn
    ctx.fillStyle = '#7ec47e';
    ctx.fillRect(0, 0, size, size);
    // East Sumida River water
    ctx.fillStyle = '#2da8d8';
    ctx.fillRect(toPxX(14.5), 0, size - toPxX(14.5), size);
    ctx.fillStyle = '#60ccf0';
    ctx.fillRect(toPxX(17.5), 0, 14 * scX, size);
    // Stone embankment strip
    ctx.fillStyle = '#b9b2a4';
    ctx.fillRect(toPxX(12.2), 0, 2.8 * scX, size);
    // Main cobblestone promenade (x = -11..+12)
    ctx.fillStyle = '#e8dfd1';
    ctx.fillRect(toPxX(-10.5), toPxZ(-60), 22.5 * scX, 120 * scZ);
    ctx.fillStyle = '#dcd0bc';
    for (let wz = -54; wz <= 54; wz += 4) {
      ctx.fillRect(toPxX(-8.5), toPxZ(wz), 18 * scX, 1.4 * scZ);
    }
    // Red-brick waterside accent lane
    ctx.fillStyle = '#d6998a';
    ctx.fillRect(toPxX(7.5), toPxZ(-58), 3.6 * scX, 116 * scZ);
    // North & South Gate Plazas
    for (const [px, pz, col] of [[0, -52, '#f8d7d0'], [0, 52, '#e2edd8']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(toPxX(px), toPxZ(pz), 7.5 * scX, 0, Math.PI * 2);
      ctx.fill();
    }
    minimapCanvas = c;

    const gTex = new THREE.CanvasTexture(c);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(B.halfX * 2, B.halfZ * 2),
      new THREE.MeshToonMaterial({ map: gTex, gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Embankment wall & wooden railing along Sumida River (x = 13.8)
    const wallMat = new THREE.MeshToonMaterial({ color: 0xb0a99b, gradientMap: grad });
    const embWall = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 124), wallMat);
    embWall.position.set(14.0, 0.45, 0);
    const railBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.16, 122),
      new THREE.MeshToonMaterial({ color: 0x8b4513, gradientMap: grad })
    );
    railBar.position.set(13.6, 1.32, 0);
    group.add(embWall, railBar);

    const postCount = 24;
    const postInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.09, 0.11, 1.35, 6),
      new THREE.MeshToonMaterial({ color: 0x7c3f1d, gradientMap: grad }),
      postCount
    );
    for (let i = 0; i < postCount; i++) {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(13.6, 0.68, -56 + i * 4.85);
      dummy.updateMatrix();
      postInst.setMatrixAt(i, dummy.matrix);
    }
    postInst.instanceMatrix.needsUpdate = true;
    group.add(postInst);

    // Instanced Sumida River Waves
    const waveCount = 26;
    waveInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(2.6, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.56, side: THREE.DoubleSide }),
      waveCount
    );
    const waveCols = [0xbae6fd, 0x7dd3fc, 0xe0f2fe, 0x38bdf8];
    for (let i = 0; i < waveCount; i++) {
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(18 + (i % 4) * 6.5, 0.08, -56 + Math.floor(i / 4) * 16 + (i % 3) * 2.5);
      dummy.updateMatrix();
      waveInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(waveCols[i % waveCols.length]);
      waveInst.setColorAt(i, colTmp);
    }
    waveInst.instanceMatrix.needsUpdate = true;
    if (waveInst.instanceColor) waveInst.instanceColor.needsUpdate = true;
    group.add(waveInst);

    // Instanced Sakura & Weeping Willow Trees lining the promenade (2 draw calls!)
    const treeSpots = [];
    for (let z = -46; z <= 46; z += 9.2) {
      treeSpots.push([-13.5, z, 1.05, 0xffb7c5]); // West sakura row
      treeSpots.push([-22.0, z + 3.5, 1.2, (Math.abs(z) % 18 < 9) ? 0x52b788 : 0xffd6e0]);
      if (Math.abs(z) > 10) {
        treeSpots.push([11.6, z, 0.88, 0x74c69d]); // Riverside willows
      }
    }
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.22, 0.34, 3.4, 7),
      new THREE.MeshToonMaterial({ color: 0x6b4a33, gradientMap: grad }),
      treeSpots.length
    );
    const crownInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(2.1, 1),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      treeSpots.length
    );
    treeSpots.forEach(([tx, tz, sc, hex], i) => {
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(tx, 1.7 * sc, tz);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 3.9 * sc, tz);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(hex);
      crownInst.setColorAt(i, colTmp);

      if (tx >= B.minX - 1 && tx <= B.maxX + 1) {
        colliders.push({ x: tx, z: tz, r: 0.72 * sc });
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    crownInst.instanceMatrix.needsUpdate = true;
    if (crownInst.instanceColor) crownInst.instanceColor.needsUpdate = true;
    group.add(trunkInst, crownInst);

    // Instanced Traditional Vermilion Lanterns along the promenade (2 draw calls)
    const lanternZs = [-42, -28, -14, 0, 14, 28, 42];
    const lPostInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.08, 0.1, 2.7, 6),
      new THREE.MeshToonMaterial({ color: 0x3f2c22, gradientMap: grad }),
      lanternZs.length * 2
    );
    const lGlowInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.58, 8),
      new THREE.MeshBasicMaterial({ color: 0xffd670 }),
      lanternZs.length * 2
    );
    lanternZs.forEach((lz, i) => {
      [-9.2, 8.2].forEach((lx, si) => {
        const idx = i * 2 + si;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(lx, 1.35, lz);
        dummy.updateMatrix();
        lPostInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(lx, 2.75, lz);
        dummy.updateMatrix();
        lGlowInst.setMatrixAt(idx, dummy.matrix);
        colliders.push({ x: lx, z: lz, r: 0.36 });
      });
    });
    lPostInst.instanceMatrix.needsUpdate = true;
    lGlowInst.instanceMatrix.needsUpdate = true;
    group.add(lPostInst, lGlowInst);

    // Instanced Waterside Wooden Benches (1 draw call)
    const benchZs = [-22, 18];
    const benchInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.95, 0.52, 2.8),
      new THREE.MeshToonMaterial({ color: 0xa46c44, gradientMap: grad }),
      benchZs.length
    );
    benchZs.forEach((bz, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(11.4, 0.35, bz);
      dummy.updateMatrix();
      benchInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: 11.4, z: bz, r: 0.95 });
    });
    benchInst.instanceMatrix.needsUpdate = true;
    group.add(benchInst);

    // Scenic Red Azuma-motif Bridge spanning the Sumida River (east backdrop)
    const redMat = new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.65, 5.4), redMat);
    bridgeDeck.position.set(26, 2.2, 4);
    const bridgeArch = new THREE.Mesh(new THREE.TorusGeometry(9.5, 0.42, 6, 16, Math.PI), redMat);
    bridgeArch.position.set(26, 2.2, 1.5);
    group.add(bridgeDeck, bridgeArch);

    // Distant Tokyo Skytree Landmark Silhouette across Sumida River (north-east backdrop)
    const skyMat = new THREE.MeshToonMaterial({ color: 0xdbeafe, gradientMap: grad });
    const skyBase = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.0, 26, 8), skyMat);
    skyBase.position.set(36, 13, -44);
    const skyDeck = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 2.6, 2.6, 10), new THREE.MeshToonMaterial({ color: 0x38bdf8, gradientMap: grad }));
    skyDeck.position.set(36, 26, -44);
    const skySpire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.5, 22, 8), skyMat);
    skySpire.position.set(36, 37, -44);
    group.add(skyBase, skyDeck, skySpire);

    // Gates & Signposts
    addGateArch(group, {
      x: 0, z: -53.5, yaw: 0,
      pillarColor: 0xc83e2b, beamColor: 0xb91c1c, trimColor: 0xeab308,
      signLines: ['浅草 · 雷門 入口', 'ASAKUSA →'],
      signBg: '#fff3e6', signBorder: '#c83e2b', signTitleCol: '#991b1b', signSubCol: '#b45309',
      requiresUnlock: 'asakusa'
    }, grad);

    addGateArch(group, {
      x: 0, z: 53.5, yaw: Math.PI,
      pillarColor: 0x6f4e37, beamColor: 0x52b788, trimColor: 0xfde68a,
      signLines: ['代々木公園の森道', '← YOYOGI PARK'],
      signBg: '#f0fdf4', signBorder: '#15803d', signTitleCol: '#14532d', signSubCol: '#166534'
    }, grad);

    addSignpostProp(group, -7.8, 0, Math.PI / 5, ['↑ 浅草 (아사쿠사)', '↓ 代々木 (요요기)'], grad, {
      wood: 0x7c4a2d, bg: '#fff8ed', border: '#c83e2b', title: '#991b1b', sub: '#166534'
    });

    // Portal Pads (instanced)
    addInstancedPads(group, [
      { x: 0, z: -50.5, fill: 0xc83e2b, ring: 0xeab308 },
      { x: 0, z: 50.5, fill: 0x52b788, ring: 0xfde047 }
    ]);

    registerPortal({
      id: 'road_asakusa_to_asakusa',
      targetZone: 'asakusa',
      from: 'road_asakusa',
      requiresUnlock: 'asakusa',
      x: 0, z: -50.5, r: 4.4,
      icon: 'map',
      jpLabel: '浅草',
      titleHtml: '浅草・雷門 (아사쿠사 진입)',
      unlockedSubLabel: '도보 이동 · 아사쿠사 입장'
    });

    registerPortal({
      id: 'road_asakusa_to_outskirts',
      targetZone: 'outskirts',
      from: 'road_asakusa',
      x: 0, z: 50.5, r: 4.4,
      icon: 'door',
      jpLabel: '代々木',
      titleHtml: '代々木公園の森道 (요요기 숲길)',
      unlockedSubLabel: '도보 이동 · 요요기 숲길 복귀'
    });

    registerSignpost({
      id: 'sign_asakusa_midway',
      x: -7.8, z: 0, r: 3.6,
      jpLabel: '道標',
      subLabel: '강변 이정표 읽기',
      titleHtml: '隅田川遊歩道 이정표',
      subHtml: '↑ 아사쿠사 · ↓ 요요기 숲길',
      toastText: '🧭 스미다강 강변 산책로: 북쪽 끝 관문 → 아사쿠사(시부야역 긴자선 키오스크 퀘스트로 해금) · 남쪽 → 요요기 숲길'
    });

    // Ambient Sakura Petals
    addAmbientParticles(group, 64, 0xffd6e0, 44, 118);
  }

  // =========================================================================
  // 2. ROAD_KAIDO: Old Kaido Post-Road (교토·오사카 옛 가도)
  // =========================================================================
  function buildKaidoRoad(group, grad) {
    const B = ROAD_BOUNDS.road_kaido;

    // Ground Texture (512x512)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const toPxX = (x) => ((x + B.halfX) / (B.halfX * 2)) * size;
    const toPxZ = (z) => ((z + B.halfZ) / (B.halfZ * 2)) * size;
    const scX = size / (B.halfX * 2);
    const scZ = size / (B.halfZ * 2);

    // Rich forested mountain earth base
    ctx.fillStyle = '#5f8d5a';
    ctx.fillRect(0, 0, size, size);

    const drawRoad = (pts, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * scX;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(toPxX(pts[0][0]), toPxZ(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toPxX(pts[i][0]), toPxZ(pts[i][1]));
      ctx.stroke();
    };

    const paths = [
      [[0, 56], [0, -56]],          // Main North-South Tokaido (Outskirts <-> Kyoto)
      [[0, 0], [-54, 0]],           // West Saigoku Kaido (Junction <-> Osaka)
      [[0, 22], [-18, 28], [-46, 34]], // South-West Harbor Branch (-> Okinawa Port)
      [[0, -14], [22, -16], [48, -18]] // North-East Snow Branch (-> Sapporo Snow Trail)
    ];
    for (const p of paths) {
      drawRoad(p, 11.2, '#b89f7d');
      drawRoad(p, 8.4, '#e0cfa9');
    }
    // Stone flagstones along main North-South & West kaido
    ctx.fillStyle = '#cfc09e';
    for (let wz = -50; wz <= 50; wz += 4.5) {
      ctx.fillRect(toPxX(-2.2), toPxZ(wz), 4.4 * scX, 2.4 * scZ);
    }
    for (let wx = -48; wx <= -8; wx += 4.5) {
      ctx.fillRect(toPxX(wx), toPxZ(-2.0), 2.5 * scX, 4.0 * scZ);
    }
    // Central Crossroads Plaza & Tea House clearing
    ctx.fillStyle = '#e5d8bc';
    ctx.beginPath();
    ctx.arc(toPxX(0), toPxZ(2), 11.5 * scX, 0, Math.PI * 2);
    ctx.fill();
    minimapCanvas = c;

    const gTex = new THREE.CanvasTexture(c);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(B.halfX * 2, B.halfZ * 2),
      new THREE.MeshToonMaterial({ map: gTex, gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Instanced Ancient Cedar Trees (杉並木) + Autumn Maples (3 draw calls!)
    const cedarSpots = [
      [-10, 42], [10, 42], [-10, 28], [10, 28], [-10, 14], [14, 14],
      [-10, -14], [10, -14], [-10, -28], [10, -28], [-10, -42], [10, -42],
      [-22, -10], [-36, -10], [-48, -10], [-22, 10], [-36, 10], [-48, 10],
      [-22, 42], [-34, 44], [-48, 22], [-56, 20], [-56, -24], [20, -24], [20, 30]
    ];
    const cedarTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.28, 0.44, 5.2, 7),
      new THREE.MeshToonMaterial({ color: 0x593a24, gradientMap: grad }),
      cedarSpots.length
    );
    const cedarCrownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.4, 6.2, 7),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      cedarSpots.length
    );
    cedarSpots.forEach(([tx, tz], i) => {
      const sc = 1.0 + (i % 3) * 0.14;
      dummy.rotation.set(0, i * 0.5, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(tx, 2.6 * sc, tz);
      dummy.updateMatrix();
      cedarTrunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 6.4 * sc, tz);
      dummy.updateMatrix();
      cedarCrownInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(i % 4 === 0 ? 0xd97736 : (i % 2 === 0 ? 0x2d6a4f : 0x3b7a57));
      cedarCrownInst.setColorAt(i, colTmp);

      if (tx >= B.minX - 1 && tx <= B.maxX + 1 && tz >= B.minZ - 1 && tz <= B.maxZ + 1) {
        colliders.push({ x: tx, z: tz, r: 0.9 * sc });
      }
    });
    cedarTrunkInst.instanceMatrix.needsUpdate = true;
    cedarCrownInst.instanceMatrix.needsUpdate = true;
    if (cedarCrownInst.instanceColor) cedarCrownInst.instanceColor.needsUpdate = true;
    group.add(cedarTrunkInst, cedarCrownInst);

    // Instanced Stone Lanterns & Roadside Milestones (2 draw calls)
    const lanternPts = [
      [-6.5, 36], [6.5, 36], [-6.5, -20], [6.5, -20], [-6.5, -38], [6.5, -38],
      [-18, -6.2], [-34, -6.2], [-18, 6.2], [-34, 6.2], [-24, 24], [-36, 38]
    ];
    const stoneInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.68, 2.1, 0.68),
      new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: grad }),
      lanternPts.length
    );
    const flameInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.42, 0.42, 0.42),
      new THREE.MeshBasicMaterial({ color: 0xfcd34d }),
      lanternPts.length
    );
    lanternPts.forEach(([lx, lz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(lx, 1.05, lz);
      dummy.updateMatrix();
      stoneInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(lx, 2.15, lz);
      dummy.updateMatrix();
      flameInst.setMatrixAt(i, dummy.matrix);
      colliders.push({ x: lx, z: lz, r: 0.5 });
    });
    stoneInst.instanceMatrix.needsUpdate = true;
    flameInst.instanceMatrix.needsUpdate = true;
    group.add(stoneInst, flameInst);

    // Central Roadside Tea House (峠の茶屋 at x = 11.5, z = 4) + Ichirizuka Mound
    const teaGroup = new THREE.Group();
    teaGroup.position.set(11.5, 0, 4);
    const woodDark = new THREE.MeshToonMaterial({ color: 0x5c3d28, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: 0x3b4a42, gradientMap: grad });
    const redCloth = new THREE.MeshToonMaterial({ color: 0xc83e2b, gradientMap: grad });
    const teaBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 4.6), woodDark);
    teaBase.position.y = 0.18;
    const teaRoof = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.8, 4), roofMat);
    teaRoof.rotation.y = Math.PI / 4;
    teaRoof.position.y = 3.9;
    const teaBench = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 3.0), redCloth);
    teaBench.position.set(-1.8, 0.52, 0);
    const parasolPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6), woodDark);
    parasolPole.position.set(-2.5, 1.4, -2.6);
    const parasolTop = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.55, 10), redCloth);
    parasolTop.position.set(-2.5, 2.8, -2.6);
    teaGroup.add(teaBase, teaRoof, teaBench, parasolPole, parasolTop);
    group.add(teaGroup);
    boxColliders.push({ minX: 8.2, maxX: 14.8, minZ: 1.2, maxZ: 6.8 });

    // Central Crossroads Edo Signpost (道標 at x = -7.2, z = 5.0)
    addSignpostProp(group, -7.2, 5.0, Math.PI / 4, ['↑京都 ←大阪', '↙沖縄港 ↓渋谷'], grad, {
      wood: 0x5c3d28, bg: '#f9f1df', border: '#5c3d28', title: '#2b1f16', sub: '#0369a1'
    });

    // 4 Directional Gates!
    // North -> Kyoto
    addGateArch(group, {
      x: 0, z: -53.5, yaw: 0,
      pillarColor: 0x5c3d28, beamColor: 0x4a7c59, trimColor: 0xe6a95b,
      signLines: ['京都 · 三条口 関所', 'KYOTO ↑'],
      signBg: '#f6f1e6', signBorder: '#6b4c35', signTitleCol: '#3f2a1d', signSubCol: '#2d6a4f',
      requiresUnlock: 'kyoto'
    }, grad);

    // West -> Osaka
    addGateArch(group, {
      x: -52.5, z: 0, yaw: Math.PI / 2,
      pillarColor: 0x831843, beamColor: 0xff4d8d, trimColor: 0x00d2c8,
      signLines: ['西国街道 · 大阪口', '← OSAKA'],
      signBg: '#fff1f5', signBorder: '#be185d', signTitleCol: '#831843', signSubCol: '#0f766e',
      requiresUnlock: 'osaka'
    }, grad);

    // South-West -> Okinawa Port Road
    addGateArch(group, {
      x: -46.5, z: 34, yaw: Math.PI / 2,
      pillarColor: 0x0369a1, beamColor: 0x00b8c8, trimColor: 0xffd166,
      signLines: ['南港 · 沖縄港への道', '← OKINAWA PORT'],
      signBg: '#ecfeff', signBorder: '#0284c7', signTitleCol: '#0c4a6e', signSubCol: '#0e7490'
    }, grad);

    // North-East -> Sapporo Snow Trail Road
    addGateArch(group, {
      x: 46.5, z: -18, yaw: -Math.PI / 2,
      pillarColor: 0x1e3a5f, beamColor: 0x7cc4e8, trimColor: 0xf4f9fd,
      signLines: ['北国 · 札幌雪原の道', 'SAPPORO SNOW →'],
      signBg: '#f0f9ff', signBorder: '#0284c7', signTitleCol: '#0c4a6e', signSubCol: '#0369a1'
    }, grad);

    // South -> Yoyogi Outskirts
    addGateArch(group, {
      x: 0, z: 53.5, yaw: Math.PI,
      pillarColor: 0x6f4e37, beamColor: 0x52b788, trimColor: 0xfde68a,
      signLines: ['代々木公園の森道', '↓ YOYOGI PARK'],
      signBg: '#f0fdf4', signBorder: '#15803d', signTitleCol: '#14532d', signSubCol: '#166534'
    }, grad);

    addInstancedPads(group, [
      { x: 0, z: -50.5, fill: 0x6b4c35, ring: 0xe6a95b },
      { x: -49.5, z: 0, fill: 0xff4d8d, ring: 0xfde047 },
      { x: -43.5, z: 34, fill: 0x00b8c8, ring: 0xffd166 },
      { x: 43.5, z: -18, fill: 0x7cc4e8, ring: 0xf6a84c },
      { x: 0, z: 50.5, fill: 0x52b788, ring: 0xfde047 }
    ]);

    registerPortal({
      id: 'road_kaido_to_kyoto',
      targetZone: 'kyoto',
      from: 'road_kaido',
      requiresUnlock: 'kyoto',
      x: 0, z: -50.5, r: 4.4,
      icon: 'map',
      jpLabel: '京都',
      titleHtml: '京都・三条口 (교토 진입)',
      unlockedSubLabel: '도보 이동 · 교토 입장'
    });

    registerPortal({
      id: 'road_kaido_to_osaka',
      targetZone: 'osaka',
      from: 'road_kaido',
      requiresUnlock: 'osaka',
      x: -49.5, z: 0, r: 4.4,
      icon: 'map',
      jpLabel: '大阪',
      titleHtml: '西国街道・大阪口 (오사카 진입)',
      unlockedSubLabel: '도보 이동 · 오사카 입장'
    });

    registerPortal({
      id: 'road_kaido_to_port',
      targetZone: 'road_okinawa_port',
      from: 'road_kaido',
      x: -43.5, z: 34, r: 4.4,
      icon: 'compass',
      jpLabel: '沖縄港',
      titleHtml: '南港・沖縄フェリー港 (오키나와 항구 길)',
      unlockedSubLabel: '도보 이동 · 항구 부두 방면'
    });

    registerPortal({
      id: 'road_kaido_to_sapporo_snow',
      targetZone: 'road_sapporo_snow',
      from: 'road_kaido',
      x: 43.5, z: -18, r: 4.4,
      icon: 'compass',
      jpLabel: '雪道',
      titleHtml: '北国・白樺雪道 (삿포로 설원 눈길)',
      unlockedSubLabel: '도보 이동 · 삿포로 눈길 방면'
    });

    registerPortal({
      id: 'road_kaido_to_outskirts',
      targetZone: 'outskirts',
      from: 'road_kaido',
      x: 0, z: 50.5, r: 4.4,
      icon: 'door',
      jpLabel: '代々木',
      titleHtml: '代々木公園の森道 (요요기 숲길)',
      unlockedSubLabel: '도보 이동 · 요요기 숲길 복귀'
    });

    registerSignpost({
      id: 'sign_kaido_crossroads',
      x: -7.2, z: 5.0, r: 3.8,
      jpLabel: '道標',
      subLabel: '옛 가도 갈림길 이정표',
      titleHtml: '東海道・西国街道 이정표',
      subHtml: '↑ 교토 · ← 오사카 · ↙ 오키나와 항구 · ↓ 시부야',
      toastText: '🧭 옛 가도 갈림길: 북쪽 → 교토 · 서쪽 → 오사카 · 남서쪽 → 오키나와 항구(부두·배) · 남쪽 → 요요기 숲길'
    });

    // Ambient warm autumn leaves
    addAmbientParticles(group, 68, 0xfbbf24, 96, 114);
  }

  // =========================================================================
  // 3. ROAD_OKINAWA_PORT: Okinawa Port Road, Pier, Lighthouse & Ferry Boat
  // =========================================================================
  function buildOkinawaPortRoad(group, grad) {
    const B = ROAD_BOUNDS.road_okinawa_port;

    // Ground Texture (512x512)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const toPxX = (x) => ((x + B.halfX) / (B.halfX * 2)) * size;
    const toPxZ = (z) => ((z + B.halfZ) / (B.halfZ * 2)) * size;
    const scX = size / (B.halfX * 2);
    const scZ = size / (B.halfZ * 2);

    // Warm tropical beach sand (north/land half)
    ctx.fillStyle = '#f5e4c3';
    ctx.fillRect(0, 0, size, size);
    // Turquoise ocean (south/sea half: z < -18)
    ctx.fillStyle = '#06b6d4';
    ctx.fillRect(0, 0, size, toPxZ(-18));
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, size, toPxZ(-36));
    // Harbor seawall strip
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, toPxZ(-19.5), size, 3.2 * scZ);
    // Coastal promenade road from north splits to pier
    ctx.strokeStyle = '#e2d4b7';
    ctx.lineWidth = 10 * scX;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(toPxX(-10), toPxZ(50));
    ctx.lineTo(toPxX(-4), toPxZ(22));
    ctx.lineTo(toPxX(0), toPxZ(-18));
    ctx.moveTo(toPxX(10), toPxZ(50));
    ctx.lineTo(toPxX(4), toPxZ(22));
    ctx.lineTo(toPxX(0), toPxZ(-18));
    ctx.stroke();
    // Wooden pier silhouette on minimap
    ctx.fillStyle = '#a47148';
    ctx.fillRect(toPxX(-5.2), toPxZ(-46), 10.4 * scX, 28 * scZ);
    minimapCanvas = c;

    const gTex = new THREE.CanvasTexture(c);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(B.halfX * 2, B.halfZ * 2),
      new THREE.MeshToonMaterial({ map: gTex, gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Harbor Seawall & Walkable Wooden Pier (x = -5.2..+5.2, z = -18..-46)
    const wallMat = new THREE.MeshToonMaterial({ color: 0xcbd5e1, gradientMap: grad });
    const woodMat = new THREE.MeshToonMaterial({ color: 0x9c6644, gradientMap: grad });
    const seawallL = new THREE.Mesh(new THREE.BoxGeometry(44, 0.9, 1.8), wallMat);
    seawallL.position.set(-27.2, 0.45, -18.2);
    const seawallR = new THREE.Mesh(new THREE.BoxGeometry(44, 0.9, 1.8), wallMat);
    seawallR.position.set(27.2, 0.45, -18.2);
    const pierDeck = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.32, 28.5), woodMat);
    pierDeck.position.set(0, 0.16, -32.2);
    group.add(seawallL, seawallR, pierDeck);

    // Keep player on land or on the wooden pier (cannot walk into deep harbor water)
    boxColliders.push({ minX: -52, maxX: -5.2, minZ: -64, maxZ: -17.6 });
    boxColliders.push({ minX: 5.2, maxX: 52, minZ: -64, maxZ: -17.6 });

    // Instanced Harbor Bollards & Pier Pilings (1 draw call)
    const pilingCoords = [];
    for (let pz = -20; pz >= -44; pz -= 4.8) {
      pilingCoords.push([-4.9, pz], [4.9, pz]);
    }
    for (let px = -20; px <= 20; px += 6) {
      if (Math.abs(px) > 6) pilingCoords.push([px, -17.4]);
    }
    const pilingInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.22, 1.35, 7),
      new THREE.MeshToonMaterial({ color: 0x6f4e37, gradientMap: grad }),
      pilingCoords.length
    );
    pilingCoords.forEach(([px, pz], i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 0.68, pz);
      dummy.updateMatrix();
      pilingInst.setMatrixAt(i, dummy.matrix);
    });
    pilingInst.instanceMatrix.needsUpdate = true;
    group.add(pilingInst);

    // Instanced Shimmering Ocean Waves (1 draw call)
    const waveCount = 28;
    waveInst = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(3.4, 0.45),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.58, side: THREE.DoubleSide }),
      waveCount
    );
    const waveCols = [0x99f6e4, 0x67e8f9, 0xe0f2fe, 0x38bdf8];
    for (let i = 0; i < waveCount; i++) {
      const wx = -38 + (i % 7) * 12.6 + (i % 2) * 2.0;
      const wz = -22 - Math.floor(i / 7) * 10.5 - (i % 3) * 1.4;
      dummy.rotation.set(-Math.PI / 2, 0, 0);
      dummy.scale.setScalar(1);
      dummy.position.set(wx, 0.08, wz);
      dummy.updateMatrix();
      waveInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(waveCols[i % waveCols.length]);
      waveInst.setColorAt(i, colTmp);
    }
    waveInst.instanceMatrix.needsUpdate = true;
    if (waveInst.instanceColor) waveInst.instanceColor.needsUpdate = true;
    group.add(waveInst);

    // Instanced Tropical Palm Trees lining the coastal road (2 draw calls)
    const palmSpots = [
      [-17, 38], [17, 38], [-17, 24], [17, 24], [-17, 10], [17, 10],
      [-17, -4], [17, -4], [-19, -14], [19, -14], [-24, 30], [24, 30],
      [-24, 14], [24, 14], [-24, -2], [24, -2]
    ];
    const pTrunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.18, 0.28, 5.2, 7),
      new THREE.MeshToonMaterial({ color: 0x9c6b43, gradientMap: grad }),
      palmSpots.length
    );
    const pCrownInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.3, 1.5, 7),
      new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad }),
      palmSpots.length
    );
    palmSpots.forEach(([px, pz], i) => {
      dummy.rotation.set(0, i * 0.7, (i % 2 === 0 ? 1 : -1) * 0.08);
      dummy.scale.setScalar(1);
      dummy.position.set(px, 2.6, pz);
      dummy.updateMatrix();
      pTrunkInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 5.3, pz);
      dummy.updateMatrix();
      pCrownInst.setMatrixAt(i, dummy.matrix);
      if (px >= B.minX && px <= B.maxX) colliders.push({ x: px, z: pz, r: 0.48 });
    });
    pTrunkInst.instanceMatrix.needsUpdate = true;
    pCrownInst.instanceMatrix.needsUpdate = true;
    group.add(pTrunkInst, pCrownInst);

    // East Headland Red-and-White Striped Lighthouse (등대 at x = 18.5, z = -23)
    const lh = new THREE.Group();
    lh.position.set(18.5, 0, -23);
    const whiteMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad });
    const coralRedMat = new THREE.MeshToonMaterial({ color: 0xe11d48, gradientMap: grad });
    const lhRock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), new THREE.MeshToonMaterial({ color: 0x78716c, gradientMap: grad }));
    lhRock.scale.set(1.2, 0.52, 1.1);
    lhRock.position.y = 0.8;
    const lhLower = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.35, 5.4, 12), whiteMat);
    lhLower.position.y = 3.8;
    const lhBand = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.75, 3.0, 12), coralRedMat);
    lhBand.position.y = 8.0;
    const lhUpper = new THREE.Mesh(new THREE.CylinderGeometry(1.32, 1.52, 3.0, 12), whiteMat);
    lhUpper.position.y = 11.0;
    const lhLamp = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.8, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lhLamp.position.y = 13.4;
    const lhCap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 10), coralRedMat);
    lhCap.position.y = 15.1;
    // Rotating golden lighthouse beacon beam
    lighthouseBeam = new THREE.Group();
    lighthouseBeam.position.y = 13.4;
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(2.6, 16, 10, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false })
    );
    beamCone.rotation.z = Math.PI / 2;
    beamCone.position.x = -8.0;
    lighthouseBeam.add(beamCone);
    lh.add(lhRock, lhLower, lhBand, lhUpper, lhLamp, lhCap, lighthouseBeam);
    group.add(lh);

    // West Quay Harbor Ticket Shack & Cargo Crates (x = -12.5, z = -10)
    const shack = new THREE.Group();
    shack.position.set(-12.5, 0, -10);
    const shackBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.0, 4.0), whiteMat);
    shackBody.position.y = 1.5;
    const shackRoof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.45, 4.6), new THREE.MeshToonMaterial({ color: 0x0284c7, gradientMap: grad }));
    shackRoof.position.y = 3.2;
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.4), woodMat);
    crate.position.set(3.4, 0.6, 0.8);
    shack.add(shackBody, shackRoof, crate);
    group.add(shack);
    boxColliders.push({ minX: -15.5, maxX: -8.5, minZ: -12.5, maxZ: -7.5 });

    // Moored Okinawa Ferry Boat right at the Pier Tip (x = 0, z = -50.2)!
    ferryGroup = new THREE.Group();
    ferryGroup.position.set(0, 0.25, -50.2);
    const hullMat = new THREE.MeshToonMaterial({ color: 0xf8fafc, gradientMap: grad });
    const keelMat = new THREE.MeshToonMaterial({ color: 0xff6b81, gradientMap: grad });
    const tealMat = new THREE.MeshToonMaterial({ color: 0x00b8c8, gradientMap: grad });
    const winMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    const hull = new THREE.Mesh(new THREE.BoxGeometry(13.5, 2.0, 5.2), hullMat);
    hull.position.y = 1.0;
    const bow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 4.2, 4), hullMat);
    bow.rotation.z = -Math.PI / 2;
    bow.rotation.x = Math.PI / 4;
    bow.position.set(8.6, 1.05, 0);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(13.8, 0.42, 5.35), keelMat);
    stripe.position.y = 0.45;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(8.8, 2.4, 4.0), hullMat);
    cabin.position.set(-0.6, 3.0, 0);
    const cabinBand = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.72, 4.12), winMat);
    cabinBand.position.set(-0.6, 3.25, 0);
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.28, 4.3), tealMat);
    roofDeck.position.set(-0.6, 4.3, 0);
    const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 2.0, 8), keelMat);
    funnel.position.set(-2.6, 5.3, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 6), hullMat);
    mast.position.set(2.4, 6.0, 0);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.9), new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide }));
    flag.position.set(1.5, 7.1, 0);
    const gangplank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.16, 3.2), woodMat);
    gangplank.position.set(0, 0.48, 3.6);
    ferryGroup.add(hull, bow, stripe, cabin, cabinBand, roofDeck, funnel, mast, flag, gangplank);
    group.add(ferryGroup);

    // North Return Gates (NW -> Osaka, NE -> Old Kaido) + Pier Signpost
    addGateArch(group, {
      x: -10, z: 50.5, yaw: Math.PI,
      pillarColor: 0x831843, beamColor: 0xff4d8d, trimColor: 0x00d2c8,
      signLines: ['大阪 · 南港連絡道', '↑ OSAKA'],
      signBg: '#fff1f5', signBorder: '#be185d', signTitleCol: '#831843', signSubCol: '#0f766e',
      requiresUnlock: 'osaka'
    }, grad);

    addGateArch(group, {
      x: 10, z: 50.5, yaw: Math.PI,
      pillarColor: 0x5c3d28, beamColor: 0x4a7c59, trimColor: 0xe6a95b,
      signLines: ['旧街道 · 京都渋谷', '↑ OLD KAIDO'],
      signBg: '#f6f1e6', signBorder: '#6b4c35', signTitleCol: '#3f2a1d', signSubCol: '#2d6a4f'
    }, grad);

    addSignpostProp(group, 6.8, -14.5, -Math.PI / 6, ['↓ 沖縄行きフェリー', '↑ 大阪 / 旧街道'], grad, {
      wood: 0x0369a1, bg: '#ecfeff', border: '#0284c7', title: '#0c4a6e', sub: '#0f766e'
    });

    // Portal Pads
    addInstancedPads(group, [
      { x: 0, z: -43.2, y: 0.34, fill: 0x00b8c8, ring: 0xff6b81 },
      { x: -10, z: 47.5, fill: 0xff4d8d, ring: 0xfde047 },
      { x: 10, z: 47.5, fill: 0x6b4c35, ring: 0xe6a95b }
    ]);

    registerPortal({
      id: 'road_port_boat_to_okinawa',
      targetZone: 'okinawa',
      from: 'road_okinawa_port',
      requiresUnlock: 'okinawa',
      isBoat: true,
      x: 0, z: -43.2, r: 5.8,
      labelX: 0, labelY: 4.5, labelZ: -48.5,
      icon: 'map',
      jpLabel: '乗船',
      titleHtml: '⛵ 沖縄行きフェリー (오키나와행 배)',
      unlockedSubLabel: '배 클릭 · 오키나와로 출항'
    });

    registerPortal({
      id: 'road_port_to_osaka',
      targetZone: 'osaka',
      from: 'road_okinawa_port',
      requiresUnlock: 'osaka',
      x: -10, z: 47.5, r: 4.4,
      icon: 'door',
      jpLabel: '大阪',
      titleHtml: '大阪・道頓堀 (오사카 방면)',
      unlockedSubLabel: '도보 이동 · 오사카 입장'
    });

    registerPortal({
      id: 'road_port_to_kaido',
      targetZone: 'road_kaido',
      from: 'road_okinawa_port',
      x: 10, z: 47.5, r: 4.4,
      icon: 'door',
      jpLabel: '街道',
      titleHtml: '旧街道 (교토·시부야 옛 가도)',
      unlockedSubLabel: '도보 이동 · 옛 가도 복귀'
    });

    registerSignpost({
      id: 'sign_port_harbor',
      x: 6.8, z: -14.5, r: 3.8,
      jpLabel: '案内',
      subLabel: '항구 운항 안내판',
      titleHtml: '南国フェリー港 운항 안내',
      subHtml: '↓ 부두 끝 배 클릭 → 오키나와 출항',
      toastText: '⚓ 오키나와 항구 안내: 부두 끝의 배를 클릭하거나 다가가 상호작용하면 오키나와로 출항해요! (오사카역 공항 카운터 퀘스트 해금 필요)'
    });

    // Ambient sea-breeze sparkles
    addAmbientParticles(group, 60, 0x99f6e4, 62, 110);
  }

  // =========================================================================
  // 4. ROAD_SAPPORO_SNOW: Hokkaido Birch Snow Trail & Frozen Creek (삿포로 설원 눈길)
  // =========================================================================
  function buildSapporoSnowRoad(group, grad) {
    const B = ROAD_BOUNDS.road_sapporo_snow;

    // Ground Texture (512x512)
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const toPxX = (x) => ((x + B.halfX) / (B.halfX * 2)) * size;
    const toPxZ = (z) => ((z + B.halfZ) / (B.halfZ * 2)) * size;
    const scX = size / (B.halfX * 2);
    const scZ = size / (B.halfZ * 2);

    // Deep winter snowfield base
    ctx.fillStyle = '#e7f2fa';
    ctx.fillRect(0, 0, size, size);
    // Shimmering frozen ice creek cutting across midway (z = -6..+4)
    ctx.fillStyle = '#7cc4e8';
    ctx.fillRect(0, toPxZ(-5.5), size, 9.0 * scZ);
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(0, toPxZ(-3.2), size, 4.4 * scZ);
    // Cleared central snow trail (x = -7.5..+7.5)
    ctx.fillStyle = '#f4f9fd';
    ctx.fillRect(toPxX(-7.5), toPxZ(-58), 15.0 * scX, 116 * scZ);
    // Wooden bridge deck over frozen creek
    ctx.fillStyle = '#9c6644';
    ctx.fillRect(toPxX(-5.2), toPxZ(-6.5), 10.4 * scX, 11.5 * scZ);
    // North & South Gate Plazas
    for (const [px, pz, col] of [[0, -52, '#dbeafe'], [0, 52, '#fef3c7']]) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(toPxX(px), toPxZ(pz), 7.5 * scX, 0, Math.PI * 2);
      ctx.fill();
    }
    minimapCanvas = c;

    const gTex = new THREE.CanvasTexture(c);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(B.halfX * 2, B.halfZ * 2),
      new THREE.MeshToonMaterial({ map: gTex, gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    const dummy = new THREE.Object3D();
    const colTmp = new THREE.Color();

    // Wooden Snow Bridge across the frozen ice creek (x = -5.2..5.2, z = -6.5..5.0)
    const woodMat = new THREE.MeshToonMaterial({ color: 0x8b5a2b, gradientMap: grad });
    const snowMat = new THREE.MeshToonMaterial({ color: 0xf4f9fd, gradientMap: grad });
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.28, 11.5), woodMat);
    bridgeDeck.position.set(0, 0.16, -0.8);
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 11.5), woodMat);
    railL.position.set(-5.1, 0.65, -0.8);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 11.5), woodMat);
    railR.position.set(5.1, 0.65, -0.8);
    group.add(bridgeDeck, railL, railR);

    // Keep player on the bridge when crossing the frozen creek (side creek banks blocked)
    boxColliders.push({ minX: -48, maxX: -5.2, minZ: -5.8, maxZ: 3.8 });
    boxColliders.push({ minX: 5.2, maxX: 48, minZ: -5.8, maxZ: 3.8 });

    // Instanced White Birch & Snow-Capped Hokkaido Pines lining the trail (3 draw calls!)
    const treeSpots = [];
    for (let z = -44; z <= 44; z += 11) {
      if (Math.abs(z) < 8) continue;
      treeSpots.push([-12.5, z, 1.05, 0x1e5631]);
      treeSpots.push([12.5, z, 1.05, 0x2d6a4f]);
      treeSpots.push([-22.0, z + 4, 1.2, 0x1e5631]);
      treeSpots.push([22.0, z + 4, 1.2, 0x1e5631]);
    }
    const trunkInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.2, 0.3, 3.6, 7),
      new THREE.MeshToonMaterial({ color: 0xe2e8f0, gradientMap: grad }),
      treeSpots.length
    );
    const pineInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(2.2, 5.0, 7),
      new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad }),
      treeSpots.length
    );
    const capInst = new THREE.InstancedMesh(
      new THREE.ConeGeometry(1.6, 2.2, 7),
      snowMat,
      treeSpots.length
    );
    treeSpots.forEach(([tx, tz, sc, hex], i) => {
      dummy.rotation.set(0, i * 0.6, 0);
      dummy.scale.setScalar(sc);
      dummy.position.set(tx, 1.8 * sc, tz);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tx, 4.5 * sc, tz);
      dummy.updateMatrix();
      pineInst.setMatrixAt(i, dummy.matrix);
      colTmp.setHex(hex);
      pineInst.setColorAt(i, colTmp);

      dummy.position.set(tx, 6.2 * sc, tz);
      dummy.updateMatrix();
      capInst.setMatrixAt(i, dummy.matrix);

      if (tx >= B.minX - 1 && tx <= B.maxX + 1) {
        colliders.push({ x: tx, z: tz, r: 0.72 * sc });
      }
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    pineInst.instanceMatrix.needsUpdate = true;
    capInst.instanceMatrix.needsUpdate = true;
    if (pineInst.instanceColor) pineInst.instanceColor.needsUpdate = true;
    group.add(trunkInst, pineInst, capInst);

    // Instanced Warm Snow Lanterns (雪灯籠) along the snow trail (2 draw calls)
    const lanternZs = [-40, -24, -12, 12, 24, 40];
    const lBaseInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.4, 0.48, 1.1, 8),
      new THREE.MeshToonMaterial({ color: 0xdbeafe, gradientMap: grad }),
      lanternZs.length * 2
    );
    const lGlowInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.26, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xf6a84c }),
      lanternZs.length * 2
    );
    lanternZs.forEach((lz, i) => {
      [-7.2, 7.2].forEach((lx, si) => {
        const idx = i * 2 + si;
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.position.set(lx, 0.55, lz);
        dummy.updateMatrix();
        lBaseInst.setMatrixAt(idx, dummy.matrix);
        dummy.position.set(lx, 1.25, lz);
        dummy.updateMatrix();
        lGlowInst.setMatrixAt(idx, dummy.matrix);
        colliders.push({ x: lx, z: lz, r: 0.42 });
      });
    });
    lBaseInst.instanceMatrix.needsUpdate = true;
    lGlowInst.instanceMatrix.needsUpdate = true;
    group.add(lBaseInst, lGlowInst);

    // Distant Snowy Mountain Range backdrop (north-west & north-east, 2 cones)
    const peakMat = new THREE.MeshToonMaterial({ color: 0xdbeafe, gradientMap: grad });
    const peakL = new THREE.Mesh(new THREE.ConeGeometry(16, 24, 6), peakMat);
    peakL.position.set(-28, 12, -58);
    const peakR = new THREE.Mesh(new THREE.ConeGeometry(18, 28, 6), peakMat);
    peakR.position.set(28, 14, -60);
    group.add(peakL, peakR);

    // Gates & Signpost
    addGateArch(group, {
      x: 0, z: -53.5, yaw: 0,
      pillarColor: 0x1e3a5f, beamColor: 0x7cc4e8, trimColor: 0xf6a84c,
      signLines: ['札幌 · 大通雪原関所', 'SAPPORO ↑'],
      signBg: '#f0f9ff', signBorder: '#0284c7', signTitleCol: '#0c4a6e', signSubCol: '#b45309',
      requiresUnlock: 'sapporo'
    }, grad);

    addGateArch(group, {
      x: 0, z: 53.5, yaw: Math.PI,
      pillarColor: 0x5c3d28, beamColor: 0x4a7c59, trimColor: 0xe6a95b,
      signLines: ['旧街道 · 京都大阪方面', '↓ OLD KAIDO'],
      signBg: '#f6f1e6', signBorder: '#6b4c35', signTitleCol: '#3f2a1d', signSubCol: '#2d6a4f'
    }, grad);

    addSignpostProp(group, -7.2, 8.5, Math.PI / 5, ['↑ 札幌 (삿포로)', '↓ 旧街道 (옛 가도)'], grad, {
      wood: 0x1e3a5f, bg: '#f0f9ff', border: '#0284c7', title: '#0c4a6e', sub: '#854d0e'
    });

    // Portal Pads
    addInstancedPads(group, [
      { x: 0, z: -50.5, fill: 0x7cc4e8, ring: 0xf6a84c },
      { x: 0, z: 50.5, fill: 0x6b4c35, ring: 0xe6a95b }
    ]);

    registerPortal({
      id: 'road_sapporo_snow_to_sapporo',
      targetZone: 'sapporo',
      from: 'road_sapporo_snow',
      requiresUnlock: 'sapporo',
      x: 0, z: -50.5, r: 4.4,
      icon: 'map',
      jpLabel: '札幌',
      titleHtml: '札幌・大通雪まつり (삿포로 진입)',
      unlockedSubLabel: '도보 이동 · 삿포로 입장'
    });

    registerPortal({
      id: 'road_sapporo_snow_to_kaido',
      targetZone: 'road_kaido',
      from: 'road_sapporo_snow',
      x: 0, z: 50.5, r: 4.4,
      icon: 'door',
      jpLabel: '街道',
      titleHtml: '旧街道 (교토·오사카 옛 가도)',
      unlockedSubLabel: '도보 이동 · 옛 가도 복귀'
    });

    registerSignpost({
      id: 'sign_sapporo_snow_trail',
      x: -7.2, z: 8.5, r: 3.6,
      jpLabel: '道標',
      subLabel: '설원 눈길 이정표 읽기',
      titleHtml: '白樺雪道 이정표',
      subHtml: '↑ 삿포로 · ↓ 옛 가도',
      toastText: '🧭 삿포로 설원 눈길: 북쪽 끝 관문 → 삿포로(오키나와 나하 공항 카운터 퀘스트로 해금) · 남쪽 → 옛 가도'
    });

    // Ambient falling snowflakes (72 <= 90 budget)
    addAmbientParticles(group, 72, 0xffffff, 48, 118);
  }

  function addAmbientParticles(group, count, colorHex, spanX, spanZ) {
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * spanX;
      pPos[i * 3 + 1] = 0.8 + Math.random() * 11;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * spanZ;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: colorHex, size: 0.3, transparent: true, opacity: 0.8, depthWrite: false })
    );
    group.add(ambientPoints);
  }

  // =========================================================================
  // LIFECYCLE: clear, enter, resolveCollision, update, drawMinimap
  // =========================================================================
  function clearLabels() {
    for (const p of portals) {
      if (p.labelEl && p.labelEl.parentNode) p.labelEl.parentNode.removeChild(p.labelEl);
    }
    for (const s of signposts) {
      if (s.labelEl && s.labelEl.parentNode) s.labelEl.parentNode.removeChild(s.labelEl);
    }
    portals = [];
    signposts = [];
  }

  function clear(group) {
    if (group && group.children) {
      while (group.children.length) group.remove(group.children[0]);
    }
    if (!group || group === activeGroupRef) {
      active = false;
      activeZoneId = null;
      activeGroupRef = null;
      clearLabels();
      colliders = [];
      boxColliders = [];
      ambientPoints = null;
      waveInst = null;
      ferryGroup = null;
      lighthouseBeam = null;
      barrierMeshes = [];
      minimapCanvas = null;
    }
  }

  function enter(group, fxLayer, opts) {
    const zoneId = (opts && opts.zoneId && ROAD_BOUNDS[opts.zoneId]) ? opts.zoneId : 'road_asakusa';
    if (activeGroupRef && activeGroupRef !== group) {
      clear(activeGroupRef);
    }
    clear(group);
    active = true;
    activeZoneId = zoneId;
    activeGroupRef = group;
    labelLayer = fxLayer || null;
    labelsHidden = false;

    const grad = Toon ? Toon.getToonGradient() : null;
    if (zoneId === 'road_asakusa') buildAsakusaRoad(group, grad);
    else if (zoneId === 'road_kaido') buildKaidoRoad(group, grad);
    else if (zoneId === 'road_okinawa_port') buildOkinawaPortRoad(group, grad);
    else if (zoneId === 'road_sapporo_snow') buildSapporoSnowRoad(group, grad);

    let meshCount = 0;
    let instancedCount = 0;
    let pointsCount = 0;
    if (group && group.traverse) {
      group.traverse((obj) => {
        if (obj.isInstancedMesh) instancedCount++;
        else if (obj.isMesh) meshCount++;
        else if (obj.isPoints) pointsCount++;
      });
    }
    lastBuildStats = {
      zoneId,
      meshCount,
      instancedCount,
      pointsCount,
      approxDrawCalls: meshCount + instancedCount + pointsCount,
      portalCount: portals.length,
      signpostCount: signposts.length,
      glbBytes: 0,
      maxTexturePx: 512
    };

    const sp = spawnFor(zoneId, opts && opts.from);
    return {
      spawnPos: { x: sp.x, z: sp.z },
      spawnYaw: sp.yaw,
      stats: lastBuildStats
    };
  }

  function refreshUnlockStates(study) {
    for (const p of portals) {
      if (!p.requiresUnlock) continue;
      const unlocked = isZoneUnlockedInStudy(p.requiresUnlock, study);
      const gate = UNLOCK_GATES[p.requiresUnlock];
      p.subLabel = (gate && !unlocked) ? gate.lockedSubLabel : p.unlockedSubLabel;
      if (p.labelEl) p.labelEl.innerHTML = makePortalBadgeHtml(p, unlocked);
    }
    for (const bm of barrierMeshes) {
      if (bm.mesh) bm.mesh.visible = !isZoneUnlockedInStudy(bm.requiresUnlock, study);
    }
  }

  function resolveCollision(nx, nz) {
    const B = ROAD_BOUNDS[activeZoneId] || ROAD_BOUNDS.road_asakusa;
    let x = Math.max(B.minX, Math.min(B.maxX, nx));
    let z = Math.max(B.minZ, Math.min(B.maxZ, nz));

    for (const b of boxColliders) {
      if (x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ) {
        const dxMin = Math.abs(x - b.minX);
        const dxMax = Math.abs(b.maxX - x);
        const dzMin = Math.abs(z - b.minZ);
        const dzMax = Math.abs(b.maxZ - z);
        const m = Math.min(dxMin, dxMax, dzMin, dzMax);
        if (m === dxMin) x = b.minX;
        else if (m === dxMax) x = b.maxX;
        else if (m === dzMin) z = b.minZ;
        else z = b.maxZ;
      }
    }

    for (const c of colliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.001) {
        x = c.x + (dx / d) * c.r;
        z = c.z + (dz / d) * c.r;
      }
    }

    x = Math.max(B.minX, Math.min(B.maxX, x));
    z = Math.max(B.minZ, Math.min(B.maxZ, z));
    return { x, z };
  }

  function hideLabels() {
    labelsHidden = true;
    for (const p of portals) if (p.labelEl) p.labelEl.style.display = 'none';
    for (const s of signposts) if (s.labelEl) s.labelEl.style.display = 'none';
  }

  function showLabels() {
    labelsHidden = false;
  }

  function update(dt, time, player, petPos, projectToScreen) {
    if (!active) return { nearest: null };

    // Gentle environmental animations
    if (ambientPoints && ambientPoints.geometry && ambientPoints.geometry.attributes && ambientPoints.geometry.attributes.position) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i + 1] -= dt * 0.48;
        arr[i] += Math.sin(time * 0.9 + i) * dt * 0.25;
        if (arr[i + 1] < 0.4) arr[i + 1] = 11.5;
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }
    if (waveInst) {
      waveInst.position.x = Math.sin(time * 0.85) * 0.6;
    }
    if (ferryGroup) {
      ferryGroup.position.y = 0.25 + Math.sin(time * 1.45) * 0.16;
      ferryGroup.rotation.z = Math.sin(time * 1.1) * 0.025;
    }
    if (lighthouseBeam) {
      lighthouseBeam.rotation.y = time * 0.65;
    }

    let nearest = null;
    let nearestDist = Infinity;

    for (const p of portals) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      if (d < p.r && d < nearestDist) {
        nearestDist = d;
        nearest = { kind: 'zone_portal', portal: p, jpLabel: p.jpLabel, subLabel: p.subLabel };
      }
      if (p.labelEl && projectToScreen) {
        if (labelsHidden || d > 44) {
          p.labelEl.style.display = 'none';
        } else {
          const lx = p.labelX != null ? p.labelX : p.x;
          const ly = p.labelY != null ? p.labelY : 3.2;
          const lz = p.labelZ != null ? p.labelZ : p.z;
          const sp = projectToScreen(new THREE.Vector3(lx, ly, lz));
          if (sp && sp.visible) {
            p.labelEl.style.display = 'block';
            p.labelEl.style.left = sp.x + 'px';
            p.labelEl.style.top = sp.y + 'px';
          } else {
            p.labelEl.style.display = 'none';
          }
        }
      }
    }

    for (const s of signposts) {
      const d = Math.hypot(player.x - s.x, player.z - s.z);
      if (d < s.r && d < nearestDist) {
        nearestDist = d;
        nearest = { kind: 'zone_interact', target: s, jpLabel: s.jpLabel, subLabel: s.subLabel };
      }
      if (s.labelEl && projectToScreen) {
        if (labelsHidden || d > 28) {
          s.labelEl.style.display = 'none';
        } else {
          const sp = projectToScreen(new THREE.Vector3(s.x, 3.6, s.z));
          if (sp && sp.visible) {
            s.labelEl.style.display = 'block';
            s.labelEl.style.left = sp.x + 'px';
            s.labelEl.style.top = sp.y + 'px';
          } else {
            s.labelEl.style.display = 'none';
          }
        }
      }
    }

    return { nearest };
  }

  function drawMinimap(ctx, w, h, player, camYaw) {
    if (!ctx || !active) return;
    const B = ROAD_BOUNDS[activeZoneId] || ROAD_BOUNDS.road_asakusa;
    ctx.clearRect(0, 0, w, h);
    if (minimapCanvas) {
      ctx.drawImage(minimapCanvas, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#d8e8dc';
      ctx.fillRect(0, 0, w, h);
    }
    const toX = (x) => ((x + B.halfX) / (B.halfX * 2)) * w;
    const toY = (z) => ((z + B.halfZ) / (B.halfZ * 2)) * h;

    for (const p of portals) {
      const unlocked = !p.requiresUnlock || isZoneUnlockedInStudy(p.requiresUnlock);
      ctx.fillStyle = (p.requiresUnlock && !unlocked) ? '#e11d48' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(toX(p.x), toY(p.z), 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    const px = toX(player.x);
    const py = toY(player.z);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(-(camYaw || 0));
    ctx.fillStyle = '#0ea5e9';
    ctx.beginPath();
    ctx.moveTo(0, -5.5);
    ctx.lineTo(4.2, 4.5);
    ctx.lineTo(-4.2, 4.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.restore();
  }

  function getMapOverview() {
    if (!active) return null;
    const B = ROAD_BOUNDS[activeZoneId] || ROAD_BOUNDS.road_asakusa;
    const titles = {
      road_asakusa: ['스미다강 강변 산책로 지도', '요요기 숲길 ↔ 아사쿠사 연결 길'],
      road_kaido: ['도카이도 · 사이고쿠 옛 가도 지도', '요요기 ↔ 교토 · 오사카 · 항구 · 설원길 갈림길'],
      road_okinawa_port: ['오키나와 항구길 · 선착장 지도', '옛 가도 · 오사카 ↔ 오키나와 페리 부두'],
      road_sapporo_snow: ['삿포로 설원길 지도', '옛 가도 ↔ 삿포로 눈 마을 연결 길']
    };
    const [titleKo, subtitleKo] = titles[activeZoneId] || ['마을로 가는 길 지도', '구역 연결 도로'];
    const spots = [];
    for (const p of portals) {
      const unlocked = !p.requiresUnlock || isZoneUnlockedInStudy(p.requiresUnlock);
      spots.push({
        x: p.x, z: p.z,
        label: p.titleKo || p.subLabel || p.jpLabel || p.id,
        kind: 'portal',
        color: (p.requiresUnlock && !unlocked) ? '#e11d48' : '#f59e0b',
        locked: !!(p.requiresUnlock && !unlocked)
      });
    }
    for (const sp of signposts) {
      spots.push({
        x: sp.x, z: sp.z,
        label: sp.titleKo || sp.subLabel || sp.jpLabel || '이정표',
        kind: 'landmark',
        color: '#16a34a'
      });
    }
    return {
      titleKo,
      subtitleKo,
      bounds: { halfX: B.halfX, halfZ: B.halfZ },
      baseCanvas: minimapCanvas,
      bgColor: activeZoneId === 'road_sapporo_snow' ? '#e5f1fa' : '#d8e8dc',
      rects: [],
      landmarks: spots,
      npcs: [],
      legend: [
        { label: '열린 관문·포털', color: '#f59e0b' },
        { label: '잠긴 관문', color: '#e11d48' },
        { label: '이정표·쉼터', color: '#16a34a' }
      ]
    };
  }

  window.ShibuyaRoads = {
    ROAD_IDS,
    UNLOCK_GATES,
    ROAD_CONNECTIONS,
    ROAD_BOUNDS,
    evaluateUnlockGate,
    spawnFor,
    enter,
    clear,
    update,
    resolveCollision,
    drawMinimap,
    getMapOverview,
    hideLabels,
    showLabels,
    refreshUnlockStates,
    getActiveZoneId: () => activeZoneId,
    getStats: () => lastBuildStats,
    getPortals: () => portals.slice(),
    getSignposts: () => signposts.slice()
  };
})();
