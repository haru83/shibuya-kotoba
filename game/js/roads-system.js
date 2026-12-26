// Cycle 318: Roads to Villages System (마을로 가는 길 · field:road_asakusa, field:road_kaido, field:road_okinawa_port)
// Lazy-loaded via KotobaZones + KotobaLazy ('roads' -> window.ShibuyaRoads).
// Features:
//   1. road_asakusa      — Sumida Riverbank Promenade (스미다강 강변 산책로):
//                          connects Yoyogi Outskirts <-> Asakusa.
//   2. road_kaido        — Old Kaido Post-Road (도카이도·사이고쿠 옛 가도):
//                          connects Yoyogi Outskirts <-> Kyoto <-> Osaka
//                                                    <-> Okinawa Port Road.
//   3. road_okinawa_port — Okinawa Harbor & Ferry Pier (오키나와 항구 길 · 부두·배·등대):
//                          connects Old Kaido & Osaka <-> Okinawa via Ferry Boat.
//   - Canvas textures <= 512px, instanced repeating props (<= 140 draw calls/zone
//     incl. cycle 340 Polyfork GLB props, per-zone GLB <= 250KB).
//   - Cycle 337: walking is always open; ticket quests gate fast
//     travel (train/flight) only, never these roads or the ferry.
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
    { from: 'road_asakusa', to: 'asakusa', requiresUnlock: null, portalId: 'road_asakusa_to_asakusa', returnPortalId: 'asakusa_to_road_asakusa' },
    { from: 'outskirts', to: 'road_kaido', requiresUnlock: null, portalId: 'enter_road_kaido', returnPortalId: 'road_kaido_to_outskirts' },
    { from: 'road_kaido', to: 'kyoto', requiresUnlock: null, portalId: 'road_kaido_to_kyoto', returnPortalId: 'kyoto_to_road_kaido' },
    { from: 'road_kaido', to: 'osaka', requiresUnlock: null, portalId: 'road_kaido_to_osaka', returnPortalId: 'osaka_to_road_kaido' },
    { from: 'road_kaido', to: 'road_okinawa_port', requiresUnlock: null, portalId: 'road_kaido_to_port', returnPortalId: 'road_port_to_kaido' },
    { from: 'osaka', to: 'road_okinawa_port', requiresUnlock: null, portalId: 'osaka_to_road_port', returnPortalId: 'road_port_to_osaka', unlockOnReturnOnly: true },
    { from: 'road_okinawa_port', to: 'okinawa', requiresUnlock: null, portalId: 'road_port_boat_to_okinawa', returnPortalId: 'okinawa_pier_to_road_port', viaBoat: true },
    { from: 'road_kaido', to: 'road_sapporo_snow', requiresUnlock: null, portalId: 'road_kaido_to_sapporo_snow', returnPortalId: 'road_sapporo_snow_to_kaido' },
    { from: 'road_sapporo_snow', to: 'sapporo', requiresUnlock: null, portalId: 'road_sapporo_snow_to_sapporo', returnPortalId: 'sapporo_to_road_sapporo_snow' }
  ]);

  const ROAD_BOUNDS = Object.freeze({
    road_asakusa: Object.freeze({ halfX: 48, halfZ: 68, minX: -16, maxX: 13.5, minZ: -56, maxZ: 56 }),
    road_kaido: Object.freeze({ halfX: 66, halfZ: 68, minX: -55, maxX: 55, minZ: -56, maxZ: 56 }),
    road_okinawa_port: Object.freeze({ halfX: 52, halfZ: 68, minX: -22, maxX: 22, minZ: -45.5, maxZ: 54 }),
    road_sapporo_snow: Object.freeze({ halfX: 48, halfZ: 68, minX: -16, maxX: 16, minZ: -56, maxZ: 56 })
  });

  // Cycle 583: quest-pill next-hop gates. On a road the pill only
  // named the destination town ("교토에서 진행") with no direction,
  // even though each road is up to 112m with 2-5 exits. Coordinates
  // mirror the registerPortal pads below (test-asserted).
  const QUEST_GATES = Object.freeze({
    road_asakusa: Object.freeze({
      asakusa: Object.freeze({ x: 0, z: -50.5, label: '아사쿠사 관문', next: 'asakusa' }),
      fallback: Object.freeze({ x: 0, z: 50.5, label: '요요기 숲길 관문', next: 'outskirts' })
    }),
    road_kaido: Object.freeze({
      kyoto: Object.freeze({ x: 0, z: -50.5, label: '교토 관문', next: 'kyoto' }),
      osaka: Object.freeze({ x: -49.5, z: 0, label: '오사카 관문', next: 'osaka' }),
      okinawa: Object.freeze({ x: -43.5, z: 34, label: '오키나와 항구 관문', next: 'road_okinawa_port' }),
      sapporo: Object.freeze({ x: 43.5, z: -18, label: '삿포로 설원길 관문', next: 'road_sapporo_snow' }),
      fallback: Object.freeze({ x: 0, z: 50.5, label: '요요기 숲길 관문', next: 'outskirts' })
    }),
    road_okinawa_port: Object.freeze({
      okinawa: Object.freeze({ x: 0, z: -43.2, label: '오키나와행 배', next: 'okinawa' }),
      osaka: Object.freeze({ x: -10, z: 47.5, label: '오사카 관문', next: 'osaka' }),
      fallback: Object.freeze({ x: 10, z: 47.5, label: '옛 가도 관문', next: 'road_kaido' })
    }),
    road_sapporo_snow: Object.freeze({
      sapporo: Object.freeze({ x: 0, z: -50.5, label: '삿포로 관문', next: 'sapporo' }),
      fallback: Object.freeze({ x: 0, z: 50.5, label: '옛 가도 관문', next: 'road_kaido' })
    })
  });
  // destTown: village id, 'harajuku', or 'world' (Shibuya quest).
  function getQuestGate(roadId, destTown) {
    const gates = QUEST_GATES[roadId];
    if (!gates) return null;
    const gate = gates[destTown] || gates.fallback;
    return gate ? { x: gate.x, z: gate.z, label: gate.label, next: gate.next } : null;
  }

  function isZoneUnlockedInStudy(zoneId, study) {
    const S = study || (typeof window !== 'undefined' && window.KotobaStudy) || null;
    if (!S) return false;
    if (typeof S.isZoneUnlocked === 'function') return !!S.isZoneUnlocked(zoneId);
    return !!(S.profile && Array.isArray(S.profile.unlockedZones) && S.profile.unlockedZones.includes(zoneId));
  }

  // Cycle 337: walking roads (incl. the ferry boat) are never blocked
  // by ticket-quest unlocks — those gate fast travel (train/flight
  // station triggers in game.js) only. Kept as an always-allowed
  // helper so callers/tests have one walking-gate contract.
  function evaluateUnlockGate(targetZone, study) {
    const gate = UNLOCK_GATES[targetZone] || null;
    return { allowed: true, targetZone, gate, message: null };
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

  // Cycle 434: road/visitor bubbles get the same ruby yomigana as
  // village ped bubbles (buildRubyHtml with the line reading, kanji
  // annotation fallback), instead of plain kanji text.
  function escHtml434(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function buildRubyText(text, reading) {
    const S = window.KotobaStudy;
    const showPitch = !!(S && S.profile && S.profile.pitchAccentOn);
    if (S && S.buildRubyHtml && reading) return S.buildRubyHtml(text, reading, showPitch);
    if (S && S.annotateKanjiHtml) return S.annotateKanjiHtml(text, showPitch);
    return reading
      ? `<ruby>${escHtml434(text)}<rt>${escHtml434(reading)}</rt></ruby>`
      : escHtml434(text);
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
    // Cycle 337: walking portals are never unlock-gated.
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      makePortalBadgeHtml(spec, true)
    );
    const p = {
      ...spec,
      requiresUnlock: null,
      subLabel: spec.unlockedSubLabel,
      lockedMessage: null,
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

    // Cycle 337: no barrier mesh — walking gates are always open.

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
    // Cycle 369: sakura/willow corners frame both gate plazas.
    treeSpots.push([-13.5, -50, 1.0, 0xffb7c5], [-13.5, 50, 1.0, 0xffd6e0],
      [11.6, -50, 0.85, 0x74c69d], [11.6, 50, 0.85, 0x95d5b2]);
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
    // Cycle 369: gate-plaza lanterns too (existing instanced pools).
    const lanternZs = [-49, -42, -28, -14, 0, 14, 28, 42, 49];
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
    const benchZs = [-38, -22, 18, 38];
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
      requiresUnlock: null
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
      requiresUnlock: null,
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
      [-22, 42], [-34, 44], [-48, 22], [-56, 20], [-56, -24], [20, -24], [20, 30],
      // Cycle 367 (G3): branch edges were bare beyond the junction,
      // especially the north-east snow branch. Same instanced pools,
      // so filling both verges costs zero extra draw calls.
      [24, -25], [36, -26], [46, -27], [30, -7], [42, -8],
      [-28, 22], [-40, 25], [-30, 42], [-44, 43]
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
      [-18, -6.2], [-34, -6.2], [-18, 6.2], [-34, 6.2], [-24, 24], [-36, 38],
      // Cycle 367: lanterns down both branch roads (same pools).
      [18, -9.5], [32, -10.5], [43, -11.5], [-18, 36], [-32, 39], [-46, -6.2]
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
      requiresUnlock: null
    }, grad);

    // West -> Osaka
    addGateArch(group, {
      x: -52.5, z: 0, yaw: Math.PI / 2,
      pillarColor: 0x831843, beamColor: 0xff4d8d, trimColor: 0x00d2c8,
      signLines: ['西国街道 · 大阪口', '← OSAKA'],
      signBg: '#fff1f5', signBorder: '#be185d', signTitleCol: '#831843', signSubCol: '#0f766e',
      requiresUnlock: null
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
      requiresUnlock: null,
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
      requiresUnlock: null,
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
    // Cycle 368 (G3): seawall ends were bare past |x|=20; extend the
    // same bollard pool to both harbour corners (zero new draw calls).
    pilingCoords.push([-26, -17.4], [-32, -17.4], [-38, -17.4],
      [26, -17.4], [32, -17.4], [38, -17.4]);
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
      [-24, 14], [24, 14], [-24, -2], [24, -2],
      // Cycle 368 (G3): fill the far east/west land edges and the
      // north gate corners in the same palm pools.
      [-30, 38], [30, 38], [-30, 20], [30, 20], [-30, 2], [30, 2],
      [-14, 46], [14, 46], [-28, -12], [28, -12]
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
      requiresUnlock: null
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
      requiresUnlock: null,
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
      requiresUnlock: null,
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
    // Cycle 368 (G3): far-edge and gate-end pines in the same pools.
    treeSpots.push([-30, -38, 1.35, 0x1e5631], [30, -38, 1.35, 0x2d6a4f],
      [-30, -14, 1.3, 0x2d6a4f], [30, -14, 1.3, 0x1e5631],
      [-30, 14, 1.3, 0x1e5631], [30, 14, 1.3, 0x2d6a4f],
      [-30, 38, 1.35, 0x2d6a4f], [30, 38, 1.35, 0x1e5631],
      [-15, -50, 1.1, 0x1e5631], [15, -50, 1.1, 0x2d6a4f],
      [-15, 50, 1.1, 0x2d6a4f], [15, 50, 1.1, 0x1e5631]);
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
    // Cycle 368 (G3): gate plazas (z=+-52) had no lanterns and the
    // trail ends went dark past z=+-40; extend the same pools.
    const lanternZs = [-48, -40, -24, -12, 12, 24, 40, 48];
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
      requiresUnlock: null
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
      requiresUnlock: null,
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
  // CYCLE 338: ROAD LIFE — roadside NPCs (custom lessons), walking
  // pedestrians with speech bubbles, monster word-battle encounters,
  // rest stalls (heal), and story spots. Roads are streets with content,
  // not empty corridors. All characters share instanced part pools.
  // =========================================================================
  function roadLesson(id, title, category, dialogue, grammar, vocab, quiz) {
    return {
      id, completionKind: 'zoneLessons', title, category, level: 1,
      dialogue, grammarPoints: [grammar], vocab, quiz: [quiz]
    };
  }
  function turn(speaker, text, pronunciation, translation) {
    return { speaker, text, pronunciation, translation };
  }

  const ROAD_LIFE = {
    road_asakusa: {
      pedCount: 14, // cycle 422
      pedLanes: [-4.2, 3.8],
      // Cycle 369 (G2/G3): the last road without pedRoutes — peds only
      // used centre lanes to z=+-44, leaving both gate plazas, the
      // west sakura edge and the east red-brick waterside lane empty.
      // Routes reach the plazas and both edges, weaving clear of the
      // photographer/fisher NPCs, rest stall, signpost and benches
      // (lateral sway is +-0.4, east lane stays x<=10.4).
      pedRoutes: [
        [[-2, 47], [-2, 12], [-2, -12], [-2, -47]],
        [[2, -47], [2, -12], [2, 12], [2, 47]],
        [[-6.5, -44], [-5.2, -26], [-4.9, -18], [-6.5, -4], [-6.5, 16], [-5.8, 34], [-4.5, 46]],
        [[-4.5, 46], [-6.2, 30], [-6.5, 8], [-5.0, -10], [-4.9, -18], [-6.2, -34], [-6.5, -44]],
        [[9.6, -44], [9.6, -24], [9.6, 0], [9.6, 24], [9.6, 44]],
        [[10.0, 44], [10.0, 24], [10.0, 0], [10.0, -24], [10.0, -44]]
      ],
      pedLines: [
        { jp: '桜がきれいですね。', pronunciation: 'さくらがきれいですね。', ko: '벚꽃이 예쁘네요.' },
        { jp: '川の風が気持ちいいです。', pronunciation: 'かわのかぜがきもちいいです。', ko: '강바람이 기분 좋아요.' },
        { jp: '浅草までもう少しです。', pronunciation: 'あさくさまでもうすこしです。', ko: '아사쿠사까지 조금만 더 가면 돼요.' },
        { jp: '写真を撮りましょう。', pronunciation: 'しゃしんをとりましょう。', ko: '사진을 찍어요.' }
      ],
      npcs: [
        {
          id: 'rd_as_photographer', name: '유키', role: '벚꽃 사진작가', titleKo: '강변 벚꽃 사진 촬영',
          x: -6.5, z: -18, yaw: 0.9, outfit: 0xec4899, pants: 0x334155, hair: 0x292524,
          lesson: roadLesson('rd_lesson_as_photo', '강변 산책로: 벚꽃 사진 부탁하기', 'travel', [
            turn('여행객', 'すみません、桜と一緒に写真を撮ってもらえますか？', 'すみません、さくらといっしょにしゃしんをとってもらえますか？', '실례합니다, 벚꽃과 함께 사진을 찍어 주실 수 있나요?'),
            turn('사진작가', 'もちろんです。川を背にして、こちらへどうぞ。', 'もちろんです。かわをせにして、こちらへどうぞ。', '물론이죠. 강을 등지고 이쪽으로 오세요.'),
            turn('사진작가', 'いい笑顔です。春の隅田川は一番きれいですよ。', 'いいえがおです。はるのすみだがわはいちばんきれいですよ。', '좋은 미소예요. 봄의 스미다강이 제일 예쁘답니다.')
          ], { rule: '〜てもらえますか', explanation: '「撮ってもらえますか」는 상대에게 부탁할 때 쓰는 정중한 표현입니다.' },
          [{ word: '桜', reading: 'さくら', meaning: '벚꽃' }, { word: '川', reading: 'かわ', meaning: '강' }],
          { question: '사진을 찍어 달라고 부탁할 때 알맞은 표현은?', options: ['写真を撮ってもらえますか', '写真を撮りますか', '写真が見えますか', '写真を買いますか'], answer: '写真を撮ってもらえますか', explanation: '「〜てもらえますか」는 부탁의 정중한 표현입니다.' })
        },
        {
          id: 'rd_as_fisher', name: '겐지', role: '강변 낚시꾼', titleKo: '스미다강 낚시 이야기',
          x: 7.5, z: 14, yaw: -0.9, outfit: 0x0ea5e9, pants: 0x475569, hair: 0x78716c,
          lesson: roadLesson('rd_lesson_as_fish', '강변 산책로: 낚시꾼에게 묻기', 'travel', [
            turn('여행객', 'こんにちは。魚は釣れますか？', 'こんにちは。さかなはつれますか？', '안녕하세요. 물고기는 잡히나요?'),
            turn('낚시꾼', '朝はよく釣れますよ。今はのんびり待っています。', 'あさはよくつれますよ。いまはのんびりまっています。', '아침에는 잘 잡혀요. 지금은 느긋하게 기다리고 있어요.'),
            turn('낚시꾼', '川の音を聞くと、心が落ち着きますね。', 'かわのおとをきくと、こころがおちつきますね。', '강 소리를 들으면 마음이 차분해지네요.')
          ], { rule: '〜は釣れますか', explanation: '「釣れる」는 물고기가 잡힌다는 뜻의 가능 표현입니다.' },
          [{ word: '魚', reading: 'さかな', meaning: '물고기' }, { word: '釣る', reading: 'つる', meaning: '낚다' }],
          { question: '「魚は釣れますか」의 뜻은?', options: ['물고기는 잡히나요?', '물고기를 먹나요?', '물고기를 사나요?', '물고기가 보이나요?'], answer: '물고기는 잡히나요?', explanation: '「釣れる」는 잡힌다는 뜻입니다.' })
        }
      ],
      monster: {
        id: 'rd_as_kappa', name: '캇파', nameJp: '河童', x: 5.5, z: -32, color: 0x22c55e,
        lesson: roadLesson('rd_lesson_as_kappa', '몬스터 단어 대결: 강변의 캇파', 'monster', [
          turn('캇파', 'きゅうりをくれたら、川の言葉を教えるよ。', 'きゅうりをくれたら、かわのことばをおしえるよ。', '오이를 주면 강의 단어를 가르쳐 줄게.'),
          turn('여행객', 'いいよ。川の言葉って何？', 'いいよ。かわのことばってなに？', '좋아. 강의 단어가 뭐야?'),
          turn('캇파', '「流れ」は川の水が動くことだよ。', '「ながれ」はかわのみずがうごくことだよ。', '「流れ」는 강물이 움직이는 것이야.')
        ], { rule: '流れ (ながれ)', explanation: '「流れ」는 물의 흐름을 뜻합니다.' },
        [{ word: '流れ', reading: 'ながれ', meaning: '흐름' }, { word: 'きゅうり', reading: 'きゅうり', meaning: '오이' }],
        { question: '강물의 흐름을 뜻하는 단어는?', options: ['流れ', '山', '雲', '星'], answer: '流れ', explanation: '「流れ(ながれ)」는 흐름입니다.' })
      },
      rest: { x: -7.5, z: 26, label: '벚꽃 벤치 쉼터', sign: ['休憩所', '벚꽃 쉼터'], color: 0xec4899 },
      story: [
        { x: 8.5, z: -6, titleHtml: '스카이트리 전망', subHtml: '강 건너 탑 바라보기', toastText: '강 건너로 스카이트리가 보여요. 아사쿠사까지 벚꽃길이 이어집니다.' },
        { x: -8.5, z: 36, titleHtml: '벚꽃 터널', subHtml: '꽃잎 흩날리는 길', toastText: '벚꽃잎이 바람에 흩날려요. 봄의 스미다강 산책로예요.' }
      ]
    },
    road_kaido: {
      pedCount: 10, // cycle 422
      pedLanes: [-4.5, 4.5],
      // Cycle 367 (G3/G2): pedestrians used to walk only the main
      // north-south lane, leaving the Osaka / harbour / snow branches
      // lifeless. Six routes now cover every branch (ping-pong).
      pedRoutes: [
        [[4.5, 44], [4.5, 6]],
        [[-4.5, -6], [-4.5, -44]],
        [[-8, 4.2], [-46, 4.2]],
        [[-2, 25.5], [-18, 31.5], [-42, 37.5]],
        [[2, -10.5], [22, -12.5], [44, -14.5]],
        [[44, -21.5], [22, -19.5], [2, -17.5]]
      ],
      pedLines: [
        { jp: '昔の道を歩くのは楽しいですね。', pronunciation: 'むかしのみちをあるくのはたのしいですね。', ko: '옛길을 걷는 건 즐겁네요.' },
        { jp: 'お茶屋で休みましょう。', pronunciation: 'おちゃやでやすみましょう。', ko: '찻집에서 쉬어요.' },
        { jp: '京都までまだ遠いです。', pronunciation: 'きょうとまでまだとおいです。', ko: '교토까지 아직 멀어요.' },
        { jp: '松の木が大きいですね。', pronunciation: 'まつのきがおおきいですね。', ko: '소나무가 크네요.' }
      ],
      npcs: [
        {
          id: 'rd_ka_teahouse', name: '하나', role: '가도 찻집 주인', titleKo: '옛 가도 찻집에서 쉬기',
          x: -8, z: -14, yaw: 1.1, outfit: 0xb45309, pants: 0x44403c, hair: 0x1c1917,
          lesson: roadLesson('rd_lesson_ka_tea', '옛 가도 찻집: 차와 경단 주문하기', 'food', [
            turn('여행객', 'こんにちは。お茶と団子をお願いします。', 'こんにちは。おちゃとだんごをおねがいします。', '안녕하세요. 차와 경단을 부탁합니다.'),
            turn('찻집 주인', 'はい、温かいお茶です。ゆっくり休んでください。', 'はい、あたたかいおちゃです。ゆっくりやすんでください。', '네, 따뜻한 차예요. 천천히 쉬세요.'),
            turn('찻집 주인', '昔の旅人もこの店で休んだんですよ。', 'むかしのたびびともこのみせでやすんだんですよ。', '옛 여행자들도 이 가게에서 쉬었답니다.')
          ], { rule: '〜をお願いします', explanation: '주문할 때 쓰는 기본 표현입니다.' },
          [{ word: 'お茶', reading: 'おちゃ', meaning: '차' }, { word: '団子', reading: 'だんご', meaning: '경단' }],
          { question: '차와 경단을 주문하는 표현은?', options: ['お茶と団子をお願いします', 'お茶と団子が見えます', 'お茶と団子を歩きます', 'お茶と団子は遠いです'], answer: 'お茶と団子をお願いします', explanation: '「〜をお願いします」는 주문 표현입니다.' })
        },
        {
          id: 'rd_ka_pilgrim', name: '소라', role: '가도 순례자', titleKo: '옛길 걷는 여행자',
          x: 8, z: 20, yaw: -1.0, outfit: 0x65a30d, pants: 0x365314, hair: 0x292524,
          lesson: roadLesson('rd_lesson_ka_walk', '옛 가도: 순례자와 길 이야기', 'travel', [
            turn('여행객', 'どこまで歩くんですか？', 'どこまであるくんですか？', '어디까지 걸어가세요?'),
            turn('순례자', '京都まで歩きます。毎日少しずつ進みます。', 'きょうとまであるきます。まいにちすこしずつすすみます。', '교토까지 걸어가요. 매일 조금씩 나아가요.'),
            turn('순례자', '急がなくても、道はつながっていますよ。', 'いそがなくても、みちはつながっていますよ。', '서두르지 않아도 길은 이어져 있어요.')
          ], { rule: '少しずつ (すこしずつ)', explanation: '「少しずつ」는 조금씩이라는 뜻입니다.' },
          [{ word: '歩く', reading: 'あるく', meaning: '걷다' }, { word: '道', reading: 'みち', meaning: '길' }],
          { question: '「少しずつ」의 뜻은?', options: ['조금씩', '갑자기', '전부', '멀리'], answer: '조금씩', explanation: '「少しずつ」는 조금씩입니다.' })
        }
      ],
      monster: {
        id: 'rd_ka_tanuki', name: '다누키', nameJp: '狸', x: -12, z: 30, color: 0xa16207,
        lesson: roadLesson('rd_lesson_ka_tanuki', '몬스터 단어 대결: 가도의 다누키', 'monster', [
          turn('다누키', 'ぼくは葉っぱで姿を変えられるんだ。', 'ぼくははっぱですがたをかえられるんだ。', '나는 나뭇잎으로 모습을 바꿀 수 있어.'),
          turn('여행객', 'すごい！本当に変身できるの？', 'すごい！ほんとうにへんしんできるの？', '대단해! 정말 변신할 수 있어?'),
          turn('다누키', '「化ける」は姿を変えるという意味だよ。', '「ばける」はすがたをかえるといういみだよ。', '「化ける」는 모습을 바꾼다는 뜻이야.')
        ], { rule: '化ける (ばける)', explanation: '「化ける」는 다른 모습으로 변한다는 뜻입니다.' },
        [{ word: '化ける', reading: 'ばける', meaning: '변신하다' }, { word: '葉っぱ', reading: 'はっぱ', meaning: '나뭇잎' }],
        { question: '모습을 바꾸는 것을 뜻하는 단어는?', options: ['化ける', '泳ぐ', '寝る', '笑う'], answer: '化ける', explanation: '「化ける(ばける)」는 변신하다입니다.' })
      },
      rest: { x: 9, z: -26, label: '가도 찻집 쉼터', sign: ['茶屋', '가도 찻집'], color: 0xb45309 },
      story: [
        { x: -9, z: 2, titleHtml: '이정표 돌', subHtml: '옛 여행자의 표지', toastText: '돌 이정표에 옛 지명이 새겨져 있어요. 여행자들은 여기서 방향을 확인했어요.' },
        { x: 14, z: 12, titleHtml: '소나무 가로수', subHtml: '수백 년 된 소나무', toastText: '길가의 소나무는 수백 년 동안 여행자를 지켜봤다고 해요.' }
      ]
    },
    road_okinawa_port: {
      pedCount: 12, // cycle 422
      pedLanes: [-4.5, 4.5],
      // Cycle 368 (G2/G3): port pedestrians walked straight lanes at
      // x=+-4.5 (pier edge, through the bollards) and never used the
      // two north gate forks or the harbourfront. Routes now follow
      // the promenade forks, the land-side harbourfront (z=-15.5,
      // clear of the water colliders) and the pier centre.
      pedRoutes: [
        [[-10, 46], [-7.5, 30], [-4, 20], [-1.8, -8], [-1.8, -38]],
        [[10, 46], [7.5, 30], [4, 20], [1.8, -8], [1.8, -38]],
        [[-19, -15.5], [-6, -15.5], [6, -15.5], [19, -15.5]],
        [[19, -13.5], [6, -13.5], [-6, -13.5], [-19, -13.5]],
        [[-10, 46], [-4, 34], [4, 34], [10, 46]],
        [[0, 40], [0, 12], [0, -16], [0, -40]]
      ],
      pedLines: [
        { jp: '海の色がきれいですね。', pronunciation: 'うみのいろがきれいですね。', ko: '바다 색이 예쁘네요.' },
        { jp: '船がもうすぐ出ます。', pronunciation: 'ふねがもうすぐでます。', ko: '배가 곧 출발해요.' },
        { jp: '港の風は強いです。', pronunciation: 'みなとのかぜはつよいです。', ko: '항구 바람은 세요.' },
        { jp: '魚がたくさんいます。', pronunciation: 'さかながたくさんいます。', ko: '물고기가 많아요.' }
      ],
      npcs: [
        {
          id: 'rd_po_fisher', name: '카이', role: '항구 어부', titleKo: '항구에서 배 이야기',
          x: -8.5, z: -8, yaw: 1.0, outfit: 0x0284c7, pants: 0x0c4a6e, hair: 0x1c1917,
          lesson: roadLesson('rd_lesson_po_boat', '항구 길: 어부에게 배 묻기', 'travel', [
            turn('여행객', '船はどこへ行きますか？', 'ふねはどこへいきますか？', '배는 어디로 가나요?'),
            turn('어부', '沖縄の浜辺へ行きますよ。波が穏やかです。', 'おきなわのはまべへいきますよ。なみがおだやかです。', '오키나와 해변으로 가요. 파도가 잔잔해요.'),
            turn('어부', '海の上では風が気持ちいいですよ。', 'うみのうえではかぜがきもちいいですよ。', '바다 위에서는 바람이 기분 좋아요.')
          ], { rule: '船 (ふね)', explanation: '「船」는 배를 뜻합니다.' },
          [{ word: '船', reading: 'ふね', meaning: '배' }, { word: '港', reading: 'みなと', meaning: '항구' }],
          { question: '배를 뜻하는 단어는?', options: ['船', '山', '駅', '橋'], answer: '船', explanation: '「船(ふね)」는 배입니다.' })
        },
        {
          id: 'rd_po_keeper', name: '미오', role: '등대지기', titleKo: '등대의 빛 이야기',
          x: 9, z: 18, yaw: -1.1, outfit: 0xf59e0b, pants: 0x78350f, hair: 0x44403c,
          lesson: roadLesson('rd_lesson_po_light', '항구 길: 등대지기와 밤바다', 'travel', [
            turn('여행객', '灯台の光は遠くまで届きますか？', 'とうだいのひかりはとおくまでとどきますか？', '등대의 빛은 멀리까지 닿나요?'),
            turn('등대지기', 'はい、船の道しるべになります。', 'はい、ふねのみちしるべになります。', '네, 배의 길잡이가 됩니다.'),
            turn('등대지기', '夜の海でも、光があれば安心です。', 'よるのうみでも、ひかりがあればあんしんです。', '밤바다에서도 빛이 있으면 안심이에요.')
          ], { rule: '灯台 (とうだい)', explanation: '「灯台」는 등대를 뜻합니다.' },
          [{ word: '灯台', reading: 'とうだい', meaning: '등대' }, { word: '光', reading: 'ひかり', meaning: '빛' }],
          { question: '등대를 뜻하는 단어는?', options: ['灯台', '港', '島', '波'], answer: '灯台', explanation: '「灯台(とうだい)」는 등대입니다.' })
        }
      ],
      monster: {
        id: 'rd_po_crab', name: '야도카리', nameJp: '宿借り', x: 6.5, z: -26, color: 0xf97316,
        lesson: roadLesson('rd_lesson_po_crab', '몬스터 단어 대결: 소라게 야도카리', 'monster', [
          turn('야도카리', 'ぼくの家は貝殻だよ。', 'ぼくのいえはかいがらだよ。', '내 집은 조개껍데기야.'),
          turn('여행객', '重くないの？', 'おもくないの？', '무겁지 않아?'),
          turn('야도카리', '大丈夫。「貝」は海辺の宝物だよ。', 'だいじょうぶ。「かい」はうみべのたからものだよ。', '괜찮아. 「貝」는 해변의 보물이야.')
        ], { rule: '貝 (かい)', explanation: '「貝」는 조개를 뜻합니다.' },
        [{ word: '貝', reading: 'かい', meaning: '조개' }, { word: '海辺', reading: 'うみべ', meaning: '해변' }],
        { question: '조개를 뜻하는 단어는?', options: ['貝', '砂', '雲', '船'], answer: '貝', explanation: '「貝(かい)」는 조개입니다.' })
      },
      rest: { x: -9.5, z: 28, label: '항구 매점 쉼터', sign: ['売店', '항구 매점'], color: 0x0284c7 },
      story: [
        { x: 10, z: -18, titleHtml: '등대 전망', subHtml: '바다를 비추는 빛', toastText: '등대가 바다를 비추고 있어요. 밤에는 배들의 길잡이가 됩니다.' },
        { x: -10, z: 8, titleHtml: '페리 출항', subHtml: '오키나와행 배', toastText: '페리가 오키나와 해변을 향해 출발 준비 중이에요. 걸어서도, 배로도 갈 수 있어요.' }
      ]
    },
    road_sapporo_snow: {
      pedCount: 12, // cycle 422
      pedLanes: [-4.2, 4.2],
      // Cycle 368 (G2/G3): snow pedestrians only used the centre
      // lanes and stopped at z=+-44, leaving gate plazas and both
      // side edges lifeless. Side routes stay on their own side of
      // the frozen creek (blocked banks x beyond +-5.2, z -5.8..3.8);
      // centre routes cross on the bridge and reach the gate plazas.
      pedRoutes: [
        [[-2.2, -47], [-2.2, -12], [-2.2, 12], [-2.2, 47]],
        [[2.2, 47], [2.2, 12], [2.2, -12], [2.2, -47]],
        [[-10.5, -44], [-10.5, -24], [-10.5, -10]],
        [[10.5, -10], [10.5, -24], [10.5, -44]],
        [[-10.5, 8], [-10.5, 24], [-10.5, 44]],
        [[10.5, 44], [10.5, 24], [10.5, 8]]
      ],
      pedLines: [
        { jp: '雪がふわふわですね。', pronunciation: 'ゆきがふわふわですね。', ko: '눈이 폭신폭신하네요.' },
        { jp: '寒いけど、きれいです。', pronunciation: 'さむいけど、きれいです。', ko: '춥지만 예뻐요.' },
        { jp: '温泉に入りたいです。', pronunciation: 'おんせんにはいりたいです。', ko: '온천에 들어가고 싶어요.' },
        { jp: '雪だるまを作りましょう。', pronunciation: 'ゆきだるまをつくりましょう。', ko: '눈사람을 만들어요.' }
      ],
      npcs: [
        {
          id: 'rd_sn_sculptor', name: '아오이', role: '눈조각가', titleKo: '설원 눈조각 만들기',
          x: -7, z: -16, yaw: 0.9, outfit: 0x38bdf8, pants: 0x1e3a8a, hair: 0x292524,
          lesson: roadLesson('rd_lesson_sn_sculpt', '설원 눈길: 눈조각가와 대화', 'travel', [
            turn('여행객', '雪の像を作っているんですか？', 'ゆきのぞうをつくっているんですか？', '눈 조각상을 만들고 계세요?'),
            turn('눈조각가', 'はい、大きな雪像です。手が冷たいですよ。', 'はい、おおきなせつぞうです。てがつめたいですよ。', '네, 커다란 눈조각이에요. 손이 차가워요.'),
            turn('눈조각가', '雪まつりでたくさんの人が見に来ます。', 'ゆきまつりでたくさんのひとがみにきます。', '눈축제에 많은 사람이 보러 와요.')
          ], { rule: '雪像 (せつぞう)', explanation: '「雪像」는 눈으로 만든 조각상을 뜻합니다.' },
          [{ word: '雪', reading: 'ゆき', meaning: '눈' }, { word: '雪像', reading: 'せつぞう', meaning: '눈조각' }],
          { question: '눈조각을 뜻하는 단어는?', options: ['雪像', '雪山', '雪道', '雪空'], answer: '雪像', explanation: '「雪像(せつぞう)」는 눈조각입니다.' })
        },
        {
          id: 'rd_sn_onsen', name: '렌', role: '온천 안내원', titleKo: '설원 온천 안내',
          x: 7.5, z: 16, yaw: -0.9, outfit: 0xdc2626, pants: 0x450a0a, hair: 0x1c1917,
          lesson: roadLesson('rd_lesson_sn_onsen', '설원 눈길: 온천 안내받기', 'travel', [
            turn('여행객', '温泉はどこにありますか？', 'おんせんはどこにありますか？', '온천은 어디에 있나요?'),
            turn('온천 안내원', '札幌の町の中にあります。温かいですよ。', 'さっぽろのまちのなかにあります。あたたかいですよ。', '삿포로 마을 안에 있어요. 따뜻해요.'),
            turn('온천 안내원', '雪を見ながら入ると、気持ちいいです。', 'ゆきをみながらはいると、きもちいいです。', '눈을 보면서 들어가면 기분 좋아요.')
          ], { rule: '温泉 (おんせん)', explanation: '「温泉」는 온천을 뜻합니다.' },
          [{ word: '温泉', reading: 'おんせん', meaning: '온천' }, { word: '温かい', reading: 'あたたかい', meaning: '따뜻하다' }],
          { question: '온천을 뜻하는 단어는?', options: ['温泉', '冷蔵庫', '図書館', '空港'], answer: '温泉', explanation: '「温泉(おんせん)」는 온천입니다.' })
        }
      ],
      monster: {
        id: 'rd_sn_snowman', name: '유키다루마', nameJp: '雪だるま', x: 6, z: -30, color: 0xe0f2fe,
        lesson: roadLesson('rd_lesson_sn_snowman', '몬스터 단어 대결: 눈사람 유키다루마', 'monster', [
          turn('유키다루마', 'ぼくは雪でできているんだ。', 'ぼくはゆきでできているんだ。', '나는 눈으로 만들어졌어.'),
          turn('여행객', '寒くないの？', 'さむくないの？', '춥지 않아?'),
          turn('유키다루마', '平気だよ。「寒い」は冬の言葉だね。', 'へいきだよ。「さむい」はふゆのことばだね。', '괜찮아. 「寒い」는 겨울의 단어야.')
        ], { rule: '寒い (さむい)', explanation: '「寒い」는 춥다는 뜻입니다.' },
        [{ word: '寒い', reading: 'さむい', meaning: '춥다' }, { word: '冬', reading: 'ふゆ', meaning: '겨울' }],
        { question: '춥다는 뜻의 단어는?', options: ['寒い', '暑い', '高い', '早い'], answer: '寒い', explanation: '「寒い(さむい)」는 춥다입니다.' })
      },
      rest: { x: -8, z: 28, label: '눈길 따뜻한 쉼터', sign: ['休憩所', '눈길 쉼터'], color: 0x38bdf8 },
      story: [
        { x: 9, z: -4, titleHtml: '눈꽃 전망', subHtml: '반짝이는 설원', toastText: '햇빛에 눈꽃이 반짝여요. 설원이 끝없이 펼쳐집니다.' },
        { x: -9, z: 38, titleHtml: '눈사람 가족', subHtml: '길가의 작은 눈사람들', toastText: '길가에 작은 눈사람 가족이 서 있어요. 누군가 정성껏 만들었네요.' }
      ]
    }
  };

  let lifeChars = [];      // npc + ped entries with instanced slots
  let lifeMonsters = [];
  let lifeInteract = [];    // {kind, x, z, r, jpLabel, subLabel, target/npc, labelEl}
  let lifeInst = null;
  let lifeCounts = { npc: 0, ped: 0, monster: 0, rest: 0, story: 0 };
  const _lifeDummy = () => new THREE.Object3D();

  function setLifePart(inst, slot, x, y, z, yaw, ox, oy, oz, rx, ry, rz, sx, sy, sz) {
    if (!inst) return;
    const d = _lifeDummy();
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    d.position.set(x + ox * cosY + oz * sinY, y + oy, z - ox * sinY + oz * cosY);
    d.rotation.set(rx || 0, yaw + (ry || 0), rz || 0);
    d.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    d.updateMatrix();
    inst.setMatrixAt(slot, d.matrix);
  }

  // Cycle 367: pure polyline pose for road pedestrians. Distance is
  // clamped to the route; yaw follows travel direction (dir flips it
  // on the return leg). Garbage input still yields finite values.
  function pedestrianRoutePose(points, dist, dir) {
    const pts = (Array.isArray(points) && points.length >= 2)
      ? points.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      : [[0, 44], [0, -44]];
    const safe = pts.length >= 2 ? pts : [[0, 44], [0, -44]];
    let total = 0;
    const segs = [];
    for (let i = 1; i < safe.length; i++) {
      const len = Math.hypot(safe[i][0] - safe[i - 1][0], safe[i][1] - safe[i - 1][1]);
      segs.push(len);
      total += len;
    }
    const d = Math.max(0, Math.min(total, Number.isFinite(dist) ? dist : 0));
    let acc = 0;
    for (let i = 0; i < segs.length; i++) {
      if (d <= acc + segs[i] || i === segs.length - 1) {
        const len = segs[i] || 1;
        const u = Math.max(0, Math.min(1, (d - acc) / len));
        const x = safe[i][0] + (safe[i + 1][0] - safe[i][0]) * u;
        const z = safe[i][1] + (safe[i + 1][1] - safe[i][1]) * u;
        const sgn = dir < 0 ? -1 : 1;
        const yaw = Math.atan2((safe[i + 1][0] - safe[i][0]) * sgn,
          (safe[i + 1][1] - safe[i][1]) * sgn);
        return { x, z, yaw, total, dist: d };
      }
      acc += segs[i];
    }
    return { x: safe[0][0], z: safe[0][1], yaw: 0, total, dist: 0 };
  }

  function buildRoadLife(group, grad, zoneId) {
    const content = ROAD_LIFE[zoneId];
    lifeChars = []; lifeMonsters = []; lifeInteract = []; lifeInst = null;
    lifeCounts = { npc: 0, ped: 0, monster: 0, rest: 0, story: 0 };
    if (!content) return;
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffe1c6, gradientMap: grad });
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, side: THREE.DoubleSide });

    const pedDefs = [];
    // Cycle 422 (G2/G3): road crowds were far thinner than villages
    // (40-91 route-metres per ped vs 23-31 in towns). Counts scale
    // with total route length; extra walkers share the proven routes
    // at staggered offsets in the same instanced pools (0 new draws).
    const pedColors = [0x2563eb, 0xdb2777, 0x059669, 0xd97706, 0x7c3aed, 0x0891b2,
      0xdc2626, 0x65a30d, 0x9333ea, 0x0d9488, 0xea580c, 0x4f46e5, 0xbe185d, 0x15803d];
    const pedPants = [0x334155, 0x3b5998, 0x44403c, 0x365314, 0x1e3a8a, 0x57534e];
    const pedHair = [0x292524, 0x5c3a21, 0x1e293b, 0x8d5524, 0x78716c, 0x111827];
    const pedTotal = Math.max(1, Math.min(20, content.pedCount || 6));
    for (let i = 0; i < pedTotal; i++) {
      const lane = content.pedLanes[i % content.pedLanes.length];
      // Cycle 367: branch roads define explicit pedRoutes; linear
      // roads keep the full-length vertical lane as a 2-point route.
      const route = (content.pedRoutes && content.pedRoutes[i % content.pedRoutes.length])
        || [[lane, -44], [lane, 44]];
      const routeTotal = pedestrianRoutePose(route, 0, 1).total;
      const routeDist = content.pedRoutes
        ? routeTotal * ((i * 0.37 + 0.18) % 1)
        : Math.max(0, Math.min(routeTotal, (-40 + i * 15) + 44));
      const start = pedestrianRoutePose(route, routeDist, i % 2 === 0 ? 1 : -1);
      pedDefs.push({
        id: `${zoneId}_ped_${i}`, isPed: true,
        x: start.x, z: start.z, laneX: lane, route, routeDist, routeTotal,
        dir: i % 2 === 0 ? 1 : -1, speed: 1.5 + (i % 3) * 0.35,
        phase: i * 1.37, outfit: pedColors[i % pedColors.length],
        pants: pedPants[i % pedPants.length], hair: pedHair[i % pedHair.length],
        lineIdx: i % content.pedLines.length, bubbleCd: 3 + i * 2.9, talkT: 0
      });
    }
    const charDefs = [
      ...content.npcs.map((n, i) => ({ ...n, isNpc: true, phase: i * 1.71 })),
      ...pedDefs
    ];
    const N = charDefs.length;
    const inst = {
      shadow: new THREE.InstancedMesh(new THREE.CircleGeometry(0.58, 14), shadowMat, N),
      leg: new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), whiteToon, N * 2),
      torso: new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.78, 0.36), whiteToon, N),
      arm: new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.66, 0.2), whiteToon, N * 2),
      head: new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 12, 10), skinMat, N),
      hair: new THREE.InstancedMesh(new THREE.SphereGeometry(0.37, 12, 8), whiteToon, N)
    };
    const col = new THREE.Color();
    charDefs.forEach((c, i) => {
      col.setHex(c.pants || 0x334155);
      inst.leg.setColorAt(i * 2, col); inst.leg.setColorAt(i * 2 + 1, col);
      col.setHex(c.outfit || 0x2563eb);
      inst.torso.setColorAt(i, col);
      inst.arm.setColorAt(i * 2, col); inst.arm.setColorAt(i * 2 + 1, col);
      col.setHex(c.hair || 0x292524);
      inst.hair.setColorAt(i, col);
    });
    for (const key of Object.keys(inst)) {
      if (inst[key].instanceColor) inst[key].instanceColor.needsUpdate = true;
      group.add(inst[key]);
    }
    lifeInst = inst;
    lifeChars = charDefs.map((c, i) => ({ ...c, slot: i, yaw: c.yaw || 0 }));
    lifeCounts.npc = content.npcs.length;
    lifeCounts.ped = pedDefs.length;

    // NPC labels + talk interactables (full dialogue modal via game.js).
    for (const c of lifeChars) {
      if (!c.isNpc) continue;
      colliders.push({ x: c.x, z: c.z, r: 0.72 });
      const labelEl = makeLabel('world-marker npc-bubble interactive-marker',
        `<span class="nb-name">${c.name} (${c.role})</span><span class="nb-title">${c.titleKo}</span>`);
      const entry = {
        id: c.id, name: c.name, role: c.role, x: c.x, z: c.z, yaw: c.yaw,
        type: 'zone_custom', refId: c.lesson.id, customLesson: c.lesson, labelEl
      };
      labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'zone_npc', npc: entry });
        }
      });
      lifeInteract.push({ kind: 'zone_npc', npc: entry, x: c.x, z: c.z, r: 4.2, jpLabel: '会話', subLabel: `${c.name} (${c.role})`, labelEl, labelY: 2.6 });
    }
    // Ped speech bubbles (shown when near, cycling lines).
    for (const c of lifeChars) {
      if (!c.isPed) continue;
      const el = makeLabel('ped-chat-bubble', '');
      c.bubbleEl = el;
    }

    // Monsters: 1 word-battle encounter + 2 ambient minis, instanced.
    const mDef = content.monster;
    const monsterDefs = [
      { ...mDef, isEncounter: true, phase: 0 },
      { id: `${mDef.id}_mini1`, name: mDef.name, nameJp: mDef.nameJp, x: mDef.x - 7, z: mDef.z + 18, color: mDef.color, phase: 2.1 },
      { id: `${mDef.id}_mini2`, name: mDef.name, nameJp: mDef.nameJp, x: mDef.x + 4, z: mDef.z + 34, color: mDef.color, phase: 4.2 }
    ];
    const M = monsterDefs.length;
    const mInst = {
      shadow: new THREE.InstancedMesh(new THREE.CircleGeometry(0.62, 14), shadowMat, M),
      body: new THREE.InstancedMesh(new THREE.SphereGeometry(0.62, 14, 12), whiteToon, M),
      eye: new THREE.InstancedMesh(new THREE.SphereGeometry(0.13, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0x1c1917 }), M * 2)
    };
    monsterDefs.forEach((m, i) => { col.setHex(m.color); mInst.body.setColorAt(i, col); });
    if (mInst.body.instanceColor) mInst.body.instanceColor.needsUpdate = true;
    group.add(mInst.shadow, mInst.body, mInst.eye);
    lifeMonsters = monsterDefs.map((m, i) => ({ ...m, slot: i, homeX: m.x, homeZ: m.z, inst: mInst }));
    lifeCounts.monster = M;
    const enc = lifeMonsters[0];
    colliders.push({ x: enc.x, z: enc.z, r: 0.8 });
    const mLabel = makeLabel('world-marker npc-bubble interactive-marker',
      `<span class="nb-name">${mDef.nameJp} ${mDef.name}</span><span class="nb-title">몬스터 단어 대결</span>`);
    const mEntry = {
      id: mDef.id, name: mDef.name, role: '몬스터', x: enc.x, z: enc.z, yaw: 0,
      type: 'zone_custom', refId: mDef.lesson.id, customLesson: mDef.lesson, labelEl: mLabel
    };
    mLabel.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_npc', npc: mEntry });
      }
    });
    lifeInteract.push({ kind: 'zone_npc', npc: mEntry, x: enc.x, z: enc.z, r: 4.4, jpLabel: '対決', subLabel: `${mDef.name}와 단어 대결`, labelEl: mLabel, labelY: 2.2 });

    // Rest stall: counter + roof + sign + bench; interact heals.
    const rest = content.rest;
    const stall = new THREE.Group();
    stall.position.set(rest.x, 0, rest.z);
    const woodMat = new THREE.MeshToonMaterial({ color: 0x92400e, gradientMap: grad });
    const roofMat = new THREE.MeshToonMaterial({ color: rest.color, gradientMap: grad });
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.1, 1.2), woodMat);
    counter.position.y = 0.55;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.22, 2.2), roofMat);
    roof.position.y = 2.7; roof.rotation.z = 0.08;
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.7, 6), woodMat);
    postL.position.set(-1.7, 1.35, 0.7);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 2.7, 6), woodMat);
    postR.position.set(1.7, 1.35, 0.7);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.18, 0.7), woodMat);
    bench.position.set(0, 0.5, 1.9);
    const signTex = makeSignTexture(rest.sign, '#fff7e6', '#7c5334', '#2d1e12', '#854d0e');
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0),
      new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.position.set(0, 2.05, 0.85);
    stall.add(counter, roof, postL, postR, bench, sign);
    group.add(stall);
    colliders.push({ x: rest.x, z: rest.z, r: 1.7 });
    lifeCounts.rest = 1;
    const restLabel = makeLabel('world-marker interactive-marker shop-door-badge',
      `<span class="nb-name">${rest.label}</span><span class="nb-title">쉬면서 HP/SP 회복</span>`);
    const restTarget = {
      id: `${zoneId}_rest`, x: rest.x, z: rest.z, r: 4.2,
      jpLabel: '休憩', subLabel: `${rest.label}에서 쉬기`,
      onInteract: () => {
        // Cycle 676: a full-gauge rest must not claim recovery.
        const healed = window.KotobaGame && window.KotobaGame.healPlayer
          ? window.KotobaGame.healPlayer(9999, 9999) : null;
        if (window.KotobaGame && window.KotobaGame.showToast) {
          const msg = healed && (healed.hp > 0 || healed.sp > 0)
            ? `${rest.label}에서 푹 쉬었어요! HP/SP가 회복됐어요.`
            : `${rest.label}에서 쉬었지만 HP와 SP가 이미 가득해요.`;
          window.KotobaGame.showToast(tr(msg), 3600);
        }
      }
    };
    restLabel.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'zone_interact', target: restTarget });
      }
    });
    lifeInteract.push({ kind: 'zone_interact', target: restTarget, x: rest.x, z: rest.z, r: 4.2, jpLabel: '休憩', subLabel: restTarget.subLabel, labelEl: restLabel, labelY: 3.4 });

    // Story spots via existing signpost contract (toast story beat).
    for (const s of content.story) {
      registerSignpost({
        id: `${zoneId}_story_${s.titleHtml}`, x: s.x, z: s.z, r: 3.8,
        jpLabel: '物語', subLabel: s.subHtml, titleHtml: s.titleHtml, subHtml: s.subHtml,
        toastText: s.toastText
      });
      const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 1.1, 7),
        new THREE.MeshToonMaterial({ color: 0x9ca3af, gradientMap: grad }));
      stone.position.set(s.x, 0.55, s.z);
      group.add(stone);
      colliders.push({ x: s.x, z: s.z, r: 0.7 });
      lifeCounts.story++;
    }
    updateRoadLife(0, 0, null, null);
  }

  function updateRoadLife(dt, time, player, projectToScreen) {
    if (!lifeInst) return null;
    const content = ROAD_LIFE[activeZoneId];
    // Cycle 422: with denser road crowds, cap speech bubbles to the
    // three nearest pedestrians so the mobile screen stays readable.
    const bubbleSlots = new Set(player
      ? lifeChars.filter((c) => c.isPed)
        .map((c) => ({ slot: c.slot, d: Math.hypot(player.x - c.x, player.z - c.z) }))
        .sort((a, b) => a.d - b.d).slice(0, 2).map((e) => e.slot) // cycle 435
      : []);
    let nearest = null;
    let nearestDist = Infinity;
    for (const c of lifeChars) {
      let bob = 0, legSwing = 0, armSwing = 0;
      if (c.isPed) {
        // Cycle 367: walk the polyline route (branch roads included),
        // ping-ponging at the ends; gentle lateral sway across travel.
        c.routeDist += c.dir * c.speed * dt;
        if (c.routeDist > c.routeTotal) { c.routeDist = c.routeTotal; c.dir = -1; }
        if (c.routeDist < 0) { c.routeDist = 0; c.dir = 1; }
        const rp = pedestrianRoutePose(c.route, c.routeDist, c.dir);
        const sway = Math.sin(time * 0.7 + c.phase) * 0.4;
        c.x = rp.x + Math.cos(rp.yaw) * sway;
        c.z = rp.z - Math.sin(rp.yaw) * sway;
        c.yaw = rp.yaw;
        legSwing = Math.sin(time * 7 + c.phase) * 0.55;
        armSwing = Math.sin(time * 7 + c.phase) * 0.4;
        bob = Math.abs(Math.sin(time * 7 + c.phase)) * 0.06;
      } else {
        // Cycle 357 (G2 NPC life): road NPCs were the last stationary
        // characters with a plain bob+wave idle while village NPCs got
        // role activities in cycle 349. Reuse the same pose helper on
        // the existing instanced arm/head parts (zero new draw calls).
        const d = player ? Math.hypot(player.x - c.x, player.z - c.z) : Infinity;
        const pose = Toon.villageNpcActivityPose(c.slot, c.role, time, c.phase, d < 6.0);
        c.activityPose = pose;
        bob = Math.sin(time * 2 + c.phase) * 0.04 + pose.bob;
        if (d < 9) c.yaw = Math.atan2(player.x - c.x, player.z - c.z);
      }
      const i = c.slot, y = bob;
      const pose = c.isPed ? null : c.activityPose;
      setLifePart(lifeInst.shadow, i, c.x, 0.03, c.z, 0, 0, 0, 0, -Math.PI / 2, 0, 0);
      setLifePart(lifeInst.leg, i * 2, c.x, y, c.z, c.yaw, -0.16, 0.31, 0, legSwing, 0, 0);
      setLifePart(lifeInst.leg, i * 2 + 1, c.x, y, c.z, c.yaw, 0.16, 0.31, 0, -legSwing, 0, 0);
      setLifePart(lifeInst.torso, i, c.x, y, c.z, c.yaw, 0, 1.0, 0, 0, 0, 0);
      if (pose) {
        setLifePart(lifeInst.arm, i * 2, c.x, y, c.z, c.yaw, -0.42, 1.05, 0, pose.armLx, 0, pose.armLz);
        setLifePart(lifeInst.arm, i * 2 + 1, c.x, y, c.z, c.yaw, 0.42, 1.05, 0, pose.armRx, 0, pose.armRz);
        setLifePart(lifeInst.head, i, c.x, y, c.z, c.yaw, 0, 1.72, 0, pose.headX, pose.headY, 0);
        setLifePart(lifeInst.hair, i, c.x, y, c.z, c.yaw, 0, 1.86, -0.05, pose.headX, pose.headY, 0, 1, 0.72, 1);
      } else {
        setLifePart(lifeInst.arm, i * 2, c.x, y, c.z, c.yaw, -0.42, 1.05, 0, -armSwing, 0, 0.12);
        setLifePart(lifeInst.arm, i * 2 + 1, c.x, y, c.z, c.yaw, 0.42, 1.05, 0, armSwing, 0, -0.12);
        setLifePart(lifeInst.head, i, c.x, y, c.z, c.yaw, 0, 1.72, 0, 0, 0, 0);
        setLifePart(lifeInst.hair, i, c.x, y, c.z, c.yaw, 0, 1.86, -0.05, 0, 0, 0, 1, 0.72, 1);
      }
      // Ped speech bubble near player.
      if (c.isPed && c.bubbleEl) {
        const d = player ? Math.hypot(player.x - c.x, player.z - c.z) : Infinity;
        // Cycle 435: intermittent speech — a 4.5s talk window every
        // ~18-26s (50% chance per window), silent the rest of the
        // time instead of a bubble permanently over every walker.
        c.bubbleCd -= dt;
        if (c.talkT > 0) c.talkT -= dt;
        if (c.bubbleCd <= 0) {
          c.bubbleCd = 18 + (c.phase % 8);
          if (Math.random() < 0.5) {
            c.talkT = 4.5;
            c.lineIdx = (c.lineIdx + 1) % (content ? content.pedLines.length : 1);
          }
        }
        if (!labelsHidden && c.talkT > 0 && d < 12 && bubbleSlots.has(c.slot) && projectToScreen && content) {
          const line = content.pedLines[c.lineIdx % content.pedLines.length];
          const html = `<div class="ped-jp">${buildRubyText(line.jp, line.pronunciation)}</div><div class="ped-ko">${tr(line.ko)}</div>`;
          if (c.bubbleEl.innerHTML !== html) c.bubbleEl.innerHTML = html;
          const sp = projectToScreen(new THREE.Vector3(c.x, 2.5, c.z));
          if (sp && sp.visible) {
            c.bubbleEl.style.display = 'block';
            c.bubbleEl.style.left = sp.x + 'px';
            c.bubbleEl.style.top = sp.y + 'px';
          } else c.bubbleEl.style.display = 'none';
        } else c.bubbleEl.style.display = 'none';
      }
    }
    for (const key of Object.keys(lifeInst)) {
      if (lifeInst[key].instanceMatrix) lifeInst[key].instanceMatrix.needsUpdate = true;
    }
    for (const m of lifeMonsters) {
      const hop = Math.abs(Math.sin(time * 3.2 + m.phase)) * 0.35;
      const wx = m.homeX + Math.sin(time * 0.45 + m.phase) * 1.6;
      const wz = m.homeZ + Math.cos(time * 0.38 + m.phase) * 1.6;
      m.x = wx; m.z = wz;
      const yaw = player ? Math.atan2(player.x - wx, player.z - wz) : 0;
      setLifePart(m.inst.shadow, m.slot, wx, 0.03, wz, 0, 0, 0, 0, -Math.PI / 2, 0, 0);
      setLifePart(m.inst.body, m.slot, wx, hop, wz, yaw, 0, 0.58, 0, 0, 0, 0, 1, 0.88, 1);
      setLifePart(m.inst.eye, m.slot * 2, wx, hop, wz, yaw, -0.22, 0.78, 0.52, 0, 0, 0);
      setLifePart(m.inst.eye, m.slot * 2 + 1, wx, hop, wz, yaw, 0.22, 0.78, 0.52, 0, 0, 0);
      if (m.isEncounter) {
        const it = lifeInteract.find((x) => x.npc && x.npc.id === m.id);
        if (it) { it.x = wx; it.z = wz; it.npc.x = wx; it.npc.z = wz; }
      }
    }
    if (lifeMonsters.length && lifeMonsters[0].inst) {
      const mi = lifeMonsters[0].inst;
      for (const key of Object.keys(mi)) {
        if (mi[key].instanceMatrix) mi[key].instanceMatrix.needsUpdate = true;
      }
    }
    if (player) {
      for (const it of lifeInteract) {
        const d = Math.hypot(player.x - it.x, player.z - it.z);
        if (d < it.r && d < nearestDist) {
          nearestDist = d;
          nearest = it.kind === 'zone_npc'
            ? { kind: 'zone_npc', npc: it.npc, jpLabel: it.jpLabel, subLabel: it.subLabel }
            : { kind: 'zone_interact', target: it.target, jpLabel: it.jpLabel, subLabel: it.subLabel };
        }
        if (it.labelEl && projectToScreen) {
          if (labelsHidden || d > 36) it.labelEl.style.display = 'none';
          else {
            const sp = projectToScreen(new THREE.Vector3(it.x, it.labelY || 2.6, it.z));
            if (sp && sp.visible) {
              it.labelEl.style.display = 'block';
              it.labelEl.style.left = sp.x + 'px';
              it.labelEl.style.top = sp.y + 'px';
            } else it.labelEl.style.display = 'none';
          }
        }
      }
    }
    return nearest;
  }

  function clearRoadLife() {
    for (const it of lifeInteract) {
      if (it.labelEl && it.labelEl.parentNode) it.labelEl.parentNode.removeChild(it.labelEl);
    }
    for (const c of lifeChars) {
      if (c.bubbleEl && c.bubbleEl.parentNode) c.bubbleEl.parentNode.removeChild(c.bubbleEl);
    }
    lifeChars = []; lifeMonsters = []; lifeInteract = []; lifeInst = null;
    lifeCounts = { npc: 0, ped: 0, monster: 0, rest: 0, story: 0 };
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
      clearRoadLife();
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

  // Cycle 340: Polyfork (polyfork.dev) free low-poly GLB props on
  // the four walking roads. Guardrails: per-zone unique GLB bytes
  // <= 250KB, each model <= 1,800 triangles, expected added draws
  // (primitives x mounts) counted in stats so the <= 140/zone
  // budget stays honest even though GLBs load async. License:
  // free low-poly meshes are CC BY 4.0 / Polyfork license; credit
  // line lives in the in-game credits (index.html) and
  // game/assets/models/POLYFORK-CREDITS.md. GLB only (no .mjs/HD).
  const POLYFORK_PROPS = Object.freeze({
    // Cycle 451: after the kaido, the Sumida riverbank was the
    // sparsest Polyfork road (5 mounts over a 112m promenade, both
    // gate plazas and the mid-east waterside bare). Six extra
    // mounts reuse the same credited GLBs (no new bytes): cherry
    // trees framing both gate plazas, stone lanterns on the west
    // verge and east embankment edge, benches mid-east facing the
    // river and on the west verge. All clear of ped routes
    // (centre x +-2, west x -6.5, east x 9.6/10.0), portals,
    // NPC/monster/rest/story anchors, trees, lanterns and benches.
    road_asakusa: Object.freeze([
      { file: 'pf_cherry-tree', src: 'cherry-blossom-tree-3f7ab7', bytes: 72332, tris: 619, prims: 1, r: 0.8,
        mounts: [{ x: -10.5, z: -30, scale: 1.1 }, { x: 10.5, z: 34, scale: 1.1, rotY: 1.2 },
          { x: -11, z: -44, scale: 1.1, rotY: 2.4 }, { x: -11, z: 40, scale: 1.1, rotY: 0.6 }] },
      { file: 'pf_stone-lantern', src: 'stone-lantern-d56d0a', bytes: 61864, tris: 528, prims: 1, r: 0.45,
        mounts: [{ x: 9.5, z: -12 }, { x: -10, z: 8, rotY: 0.7 },
          { x: -10, z: -20, rotY: 1.9 }, { x: 11.8, z: -30, rotY: 0.3 }] },
      { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
        mounts: [{ x: -9.5, z: -2, rotY: Math.PI / 2 },
          { x: 11.4, z: 2, rotY: -Math.PI / 2 }, { x: -9.5, z: 21, rotY: Math.PI / 2 }] }
    ]),
    // Cycle 450: after the port road, the kaido was the sparsest
    // Polyfork road (4 mounts over the largest road bounds,
    // 110x112m, with four branch verges bare). Six extra mounts
    // reuse credited GLBs: a second torii on the north-east verge,
    // a signpost on the west (Osaka) branch, and four pine trees
    // (the snow road's 9,668-byte GLB, the only new file that
    // fits the 250KB guardrail) on the south-east, north-west,
    // snow-branch and west-branch verges. All clear of the main
    // lane (x +-4.5), branch roads, ped routes, portals, anchors,
    // cedars and lanterns.
    road_kaido: Object.freeze([
      { file: 'pf_torii-gate', src: 'torii-gate-402f30', bytes: 51796, tris: 440, prims: 1, r: 1.0,
        mounts: [{ x: -10.5, z: -34, scale: 1.3, rotY: 0.5 },
          { x: 10.5, z: -44, scale: 1.3, rotY: -0.5 }] },
      { file: 'pf_sculpted-pine', src: 'sculpted-pine-e45d4f', bytes: 97116, tris: 510, prims: 7, r: 0.9,
        mounts: [{ x: 11.5, z: -6, scale: 1.2 }, { x: -12.5, z: 24, scale: 1.2, rotY: 2.1 }] },
      { file: 'pf_signpost', src: 'signpost-ed3d77', bytes: 48908, tris: 404, prims: 3, r: 0.45,
        mounts: [{ x: 10, z: 30, rotY: -0.6 }, { x: -30, z: -8, rotY: 0.4 }] },
      { file: 'pf_pine-tree', src: 'pine-tree-3ea075', bytes: 9668, tris: 70, prims: 1, r: 0.7,
        mounts: [{ x: 16, z: 36, scale: 2.2 }, { x: -16, z: -36, scale: 2.2, rotY: 1.1 },
          { x: 28, z: -28, scale: 2.2, rotY: 2.3 }, { x: -30, z: 16, scale: 2.2, rotY: 0.6 }] }
    ]),
    // Cycle 449: the port road was the sparsest Polyfork road
    // (3 mounts, the test minimum; 241,100 unique bytes already
    // near the 250KB guardrail, so no new GLB file fits). Four
    // extra mounts of the same credited rowboat/lighthouse dress
    // the harbour water, the west beach and the harbour entrance,
    // clear of ped routes (harbourfront z -15.5/-13.5, pier
    // x +-1.8), portals, NPC/monster/rest/story anchors and palms.
    road_okinawa_port: Object.freeze([
      { file: 'pf_rowboat', src: 'rowboat-c42d85', bytes: 82540, tris: 694, prims: 3, r: 1.1,
        mounts: [{ x: -12.5, z: -20, rotY: 0.4 }, { x: 12.5, z: 8, rotY: -0.9 },
          { x: -18, z: -28, rotY: 0.9 }, { x: 18, z: -38, rotY: -1.4 },
          { x: -13.5, z: 18, rotY: 2.2 }] },
      { file: 'pf_lighthouse', src: 'harbour-lighthouse-b80263', bytes: 158560, tris: 1363, prims: 3, r: 1.8,
        mounts: [{ x: 13.5, z: -32, scale: 0.45 },
          { x: -16, z: -42, scale: 0.4, rotY: 0.6 }] }
    ]),
    // Cycle 452: after the riverbank, the snow road was the last
    // sparse Polyfork road (7 mounts over a 112m trail, both gate
    // plazas and the mid verges bare). Six extra mounts reuse the
    // same credited GLBs (no new bytes): snowmen at both gate
    // plaza corners, pines on the mid verges, street lamps on the
    // east verge. All clear of ped routes (centre x +-2.2, side
    // x +-10.5), the frozen creek banks, portals, NPC/monster/
    // rest/story anchors, instanced pines and snow lanterns.
    road_sapporo_snow: Object.freeze([
      { file: 'pf_snowman', src: 'snowman-18c02d', bytes: 87820, tris: 727, prims: 2, r: 0.6,
        mounts: [{ x: -9.5, z: -26, y: 0.3, scale: 1.2 }, { x: 9.5, z: 26, y: 0.3, scale: 1.2, rotY: -0.8 },
          { x: -13.5, z: -46, y: 0.3, scale: 1.2, rotY: 0.5 }, { x: 13.5, z: 46, y: 0.3, scale: 1.2, rotY: -1.9 }] },
      { file: 'pf_pine-tree', src: 'pine-tree-3ea075', bytes: 9668, tris: 70, prims: 1, r: 0.7,
        mounts: [{ x: -11.5, z: -8, scale: 2.2 }, { x: 11.5, z: 2, scale: 2.2, rotY: 1.4 }, { x: -10.5, z: 40, scale: 2.2, rotY: 2.6 },
          { x: 13.5, z: -18, scale: 2.2, rotY: 0.8 }, { x: -13.5, z: 18, scale: 2.2, rotY: 2.0 }] },
      { file: 'pf_street-lamp', src: 'street-lamp-b4fa26', bytes: 49772, tris: 422, prims: 1, r: 0.45,
        mounts: [{ x: 9.5, z: -38, scale: 1.1 }, { x: -9.5, z: 12, scale: 1.1, rotY: Math.PI },
          { x: 9.2, z: -14, scale: 1.1, rotY: Math.PI }, { x: 9.2, z: 34, scale: 1.1, rotY: Math.PI }] }
    ])
  });

  let polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };

  function buildPolyforkProps(group, zoneId) {
    const defs = POLYFORK_PROPS[zoneId] || [];
    let bytes = 0, draws = 0, mounts = 0;
    const Assets = (typeof window !== 'undefined' && window.ShibuyaAssets) || null;
    for (const def of defs) {
      bytes += def.bytes;
      for (const m of def.mounts) {
        draws += def.prims;
        mounts++;
        colliders.push({ x: m.x, z: m.z, r: def.r });
        if (Assets && Assets.mount) {
          Assets.mount(def.file, group, {
            x: m.x, y: m.y || 0, z: m.z,
            rotY: m.rotY || 0, scale: m.scale || 1
          });
        }
      }
    }
    polyforkStats = { glbBytes: bytes, glbDraws: draws, glbMounts: mounts };
    return polyforkStats;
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
    buildRoadLife(group, grad, zoneId);
    buildPolyforkProps(group, zoneId);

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
      approxDrawCalls: meshCount + instancedCount + pointsCount + polyforkStats.glbDraws,
      portalCount: portals.length,
      signpostCount: signposts.length,
      npcCount: lifeCounts.npc,
      pedCount: lifeCounts.ped,
      pedRouteCount: (ROAD_LIFE[zoneId] && ROAD_LIFE[zoneId].pedRoutes)
        ? ROAD_LIFE[zoneId].pedRoutes.length : 0,
      monsterCount: lifeCounts.monster,
      restCount: lifeCounts.rest,
      storyCount: lifeCounts.story,
      glbBytes: polyforkStats.glbBytes,
      glbDraws: polyforkStats.glbDraws,
      glbMounts: polyforkStats.glbMounts,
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
    // Cycle 337: walking labels never lock; keep badges in open state.
    for (const p of portals) {
      p.subLabel = p.unlockedSubLabel;
      if (p.labelEl) p.labelEl.innerHTML = makePortalBadgeHtml(p, true);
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
    for (const it of lifeInteract) if (it.labelEl) it.labelEl.style.display = 'none';
    for (const c of lifeChars) if (c.bubbleEl) c.bubbleEl.style.display = 'none';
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

    const lifeNearest = updateRoadLife(dt, time, player, projectToScreen);
    if (lifeNearest) {
      const lx = lifeNearest.npc ? lifeNearest.npc.x : lifeNearest.target.x;
      const lz = lifeNearest.npc ? lifeNearest.npc.z : lifeNearest.target.z;
      const ld = Math.hypot(player.x - lx, player.z - lz);
      if (ld < nearestDist) nearest = lifeNearest;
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
    // Cycle 338: road life on the large map (NPC / monster / rest).
    const npcDots = [];
    for (const it of lifeInteract) {
      if (it.kind === 'zone_npc' && it.npc) {
        npcDots.push({ x: it.x, z: it.z, label: it.npc.name, color: it.jpLabel === '対決' ? '#e11d48' : '#f59e0b', done: false });
      } else if (it.kind === 'zone_interact') {
        spots.push({ x: it.x, z: it.z, label: it.subLabel, kind: 'landmark', color: '#16a34a' });
      }
    }
    return {
      titleKo,
      subtitleKo,
      bounds: { halfX: B.halfX, halfZ: B.halfZ },
      baseCanvas: minimapCanvas,
      bgColor: activeZoneId === 'road_sapporo_snow' ? '#e5f1fa' : '#d8e8dc',
      rects: [],
      landmarks: spots,
      npcs: npcDots,
      legend: [
        { label: '관문·포털·NPC', color: '#f59e0b' },
        { label: '몬스터 대결', color: '#e11d48' },
        { label: '이정표·쉼터·이야기', color: '#16a34a' }
      ]
    };
  }

  window.ShibuyaRoads = {
    ROAD_IDS,
    UNLOCK_GATES,
    ROAD_CONNECTIONS,
    ROAD_BOUNDS,
    evaluateUnlockGate,
    getQuestGate,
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
    getSignposts: () => signposts.slice(),
    getLifeCounts: () => ({ ...lifeCounts }),
    getLifeInteract: () => lifeInteract.slice(),
    getLifeChars: () => lifeChars.slice(),
    pedestrianRoutePose,
    ROAD_LIFE
  };
})();
