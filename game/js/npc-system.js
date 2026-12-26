(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let npcs = [];
  let outdoorNpcs = [];
  let shopMarkers = [];
  let shopsList = [];
  // Cycle 43: shop -> member NPCs, built once at init. drawRadar
  // used to re-filter the whole NPC list per shop per redraw
  // (15 shops x ~55 NPCs). Entries are references, so completed
  // flags stay live.
  let shopMembers = {};
  let npcGroup = null;
  let labelLayer = null;
  let waypoint = null;
  let gpsArrow = null;
  let gpsBeacon = null;

  // Shared geometries for silky 60fps across all 55 NPCs + their living dioramas
  // Cycle 339: outdoor NPCs were 316 individual meshes (13 NPCs x
  // 22-27 parts incl. vignette dioramas + outlines) on top of the
  // 191-draw core scene = 507 actual draws, while the perf test
  // only measured the core. All NPC parts now batch into 10 shared
  // InstancedMesh pools keyed by unit geometry + material class,
  // with per-instance color. Outlines are dropped (same tradeoff
  // as the cycle 334-336 village NPC batching); part shapes,
  // colors, activities and animations are preserved. Vignette
  // furniture is fixed in world space (it no longer rotates with
  // a standing NPC who turns to greet the player).
  const COL = {
    skin: 0xffe1c6, pants: 0x4a5568, white: 0xfffdf7, dark: 0x2d2424,
    wood: 0xb07d52, woodDark: 0x7f5539, iron: 0x475569, red: 0xe63946,
    lantern: 0xffd166, sakura: 0xffb7c5, sakuraLight: 0xffd6e0,
    leaf: 0x74c69d, book: 0xe76f51, signBlue: 0x38bdf8,
    terracotta: 0xd97757, beret: 0xd98aa0, screen: 0x9be7ff
  };

  let npcInst = null; // poolKey -> InstancedMesh
  const _dummy = new THREE.Object3D();
  const _mat4 = new THREE.Matrix4();
  const _col = new THREE.Color();

  function makePoolDefs() {
    const whiteToon = Toon.toonMat(0xffffff);
    const whiteBasic = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const sphereGeo = new THREE.SphereGeometry(0.5, 12, 10);
    return {
      box: { geo: new THREE.BoxGeometry(1, 1, 1), mat: whiteToon },
      cyl: { geo: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), mat: whiteToon },
      sphere: { geo: sphereGeo, mat: whiteToon },
      cone: { geo: new THREE.ConeGeometry(0.5, 1, 10), mat: whiteToon },
      torso: { geo: new THREE.CylinderGeometry(0.26, 0.34, 0.82, 9), mat: whiteToon },
      hair: { geo: new THREE.SphereGeometry(0.325, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), mat: whiteToon },
      basicSphere: { geo: sphereGeo, mat: whiteBasic },
      ring: {
        geo: new THREE.RingGeometry(0.76, 0.94, 20),
        mat: new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
      },
      gem: { geo: new THREE.OctahedronGeometry(0.18, 0), mat: whiteBasic },
      shadow: { geo: new THREE.PlaneGeometry(1, 1), mat: Toon.makeContactShadow(1, 0.6).material }
    };
  }

  // Part descriptor: pool + color + local transform, attached either
  // to a rig node (dynamic, follows animation) or fixed in world
  // space at the NPC's spawn transform (vignette furniture, ring).
  function addPart(parts, pool, color, pos, rot, scale, attach) {
    const part = {
      pool, color,
      pos: pos || [0, 0, 0], rot: rot || [0, 0, 0], scale: scale || [1, 1, 1],
      node: attach && attach.node ? attach.node : null,
      fixed: attach && attach.fixed ? attach.fixed : null,
      slot: -1
    };
    parts.push(part);
    return part;
  }

  function writePartMatrix(part) {
    const inst = npcInst && npcInst[part.pool];
    if (!inst || part.slot < 0) return;
    _dummy.rotation.order = 'YXZ';
    _dummy.scale.set(part.scale[0], part.scale[1], part.scale[2]);
    if (part.fixed) {
      const f = part.fixed;
      const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
      _dummy.position.set(
        f.x + part.pos[0] * c + part.pos[2] * s,
        part.pos[1],
        f.z - part.pos[0] * s + part.pos[2] * c
      );
      _dummy.rotation.set(part.rot[0], f.yaw + part.rot[1], part.rot[2]);
      _dummy.updateMatrix();
      inst.setMatrixAt(part.slot, _dummy.matrix);
    } else if (part.node) {
      _dummy.position.set(part.pos[0], part.pos[1], part.pos[2]);
      _dummy.rotation.set(part.rot[0], part.rot[1], part.rot[2]);
      _dummy.updateMatrix();
      _mat4.multiplyMatrices(part.node.matrixWorld, _dummy.matrix);
      inst.setMatrixAt(part.slot, _mat4);
    }
  }

  function buildNpcPools(group, parts) {
    const defs = makePoolDefs();
    const counts = {};
    for (const p of parts) counts[p.pool] = (counts[p.pool] || 0) + 1;
    npcInst = {};
    for (const key of Object.keys(defs)) {
      if (!counts[key]) continue;
      const inst = new THREE.InstancedMesh(defs[key].geo, defs[key].mat, counts[key]);
      inst.frustumCulled = false;
      npcInst[key] = inst;
      group.add(inst);
    }
    const nextSlot = {};
    for (const p of parts) {
      p.slot = nextSlot[p.pool] || 0;
      nextSlot[p.pool] = p.slot + 1;
      if (p.color !== null && p.color !== undefined) {
        _col.setHex(p.color);
        npcInst[p.pool].setColorAt(p.slot, _col);
      }
    }
    for (const key of Object.keys(npcInst)) {
      if (npcInst[key].instanceColor) npcInst[key].instanceColor.needsUpdate = true;
    }
    for (const p of parts) writePartMatrix(p);
    for (const key of Object.keys(npcInst)) npcInst[key].instanceMatrix.needsUpdate = true;
  }

  function syncNpcInstances(model) {
    if (!npcInst || !model) return;
    model.root.updateWorldMatrix(true, true);
    const dirty = {};
    for (const p of model.dynParts) {
      writePartMatrix(p);
      dirty[p.pool] = true;
    }
    for (const key of Object.keys(dirty)) {
      if (npcInst[key]) npcInst[key].instanceMatrix.needsUpdate = true;
    }
  }

  function getInstStats() {
    if (!npcInst) return null;
    let parts = 0;
    const pools = {};
    for (const key of Object.keys(npcInst)) {
      pools[key] = npcInst[key].count;
      parts += npcInst[key].count;
    }
    return { poolCount: Object.keys(npcInst).length, parts, pools };
  }
  function isNpcCompleted(npc, study) {
    if (!study || !study.profile || !study.profile.completed) return false;
    if (npc.type === 'keigo') return (study.profile.completed.keigo || []).includes(npc.refId);
    if (npc.type === 'anime') return (study.profile.completed.quotes || []).includes(npc.refId);
    return false;
  }

  function pickVignetteType(cfg, idx) {
    if (cfg.type === 'keigo') {
      const id = cfg.refId || '';
      if (/restaurant|ryokan|hotel/.test(id)) return 'stall';
      if (/dept-store|item-return|pharmacy|electronics|cinema/.test(id)) return 'shop';
      if (/hair-salon|bank|invitation/.test(id)) return 'cafe';
      if (/lost-property|taxi|tour-guide|direction|excuse-me|clinic/.test(id)) return 'station';
      return idx % 2 === 0 ? 'cafe' : 'bench_reader';
    }
    // 31 Anime NPCs: rich variety of cozy activities!
    const animeStyles = ['bench_reader', 'sakura_spot', 'cafe', 'bench_reader', 'sakura_spot'];
    return animeStyles[idx % animeStyles.length];
  }

  function buildVignetteParts(type, accentColor, parts, fixed) {
    const accent = accentColor || 0xff8fab;
    const F = { fixed };
    const shadow = (r) => addPart(parts, 'shadow', null, [0, 0.04, 0], [-Math.PI / 2, 0, 0], [r * 2, r * 2, 1], F);

    if (type === 'stall') {
      shadow(1.8);
      addPart(parts, 'box', COL.wood, [0, 0.48, 0.85], null, [2.1, 0.95, 0.72], F);
      for (const [px, pz] of [[-0.98, 0.85], [0.98, 0.85], [-0.98, -0.45], [0.98, -0.45]]) {
        addPart(parts, 'cyl', COL.woodDark, [px, 1.15, pz], null, [0.13, 2.3, 0.13], F);
      }
      addPart(parts, 'box', accent, [0, 2.36, 0.22], [0.14, 0, 0], [2.35, 0.14, 1.35], F);
      for (const nx of [-0.55, 0, 0.55]) {
        addPart(parts, 'box', COL.white, [nx, 2.04, 0.86], null, [0.46, 0.42, 0.05], F);
      }
      addPart(parts, 'basicSphere', COL.lantern, [1.12, 1.98, 0.88], null, [0.374, 0.55, 0.374], F);
      addPart(parts, 'cyl', COL.red, [-0.35, 1.02, 0.85], null, [0.288, 0.144, 0.288], F);
    } else if (type === 'shop') {
      shadow(1.75);
      addPart(parts, 'box', COL.white, [0, 0.48, 0.82], null, [2.1, 0.95, 0.72], F);
      for (const px of [-0.98, 0.98]) {
        addPart(parts, 'cyl', COL.iron, [px, 1.15, 0.82], null, [0.13, 2.3, 0.13], F);
      }
      addPart(parts, 'box', accent, [0, 2.32, 0.48], [0.22, 0, 0], [2.35, 0.14, 1.35], F);
      addPart(parts, 'box', accent, [-0.5, 1.12, 0.82], null, [0.34, 0.34, 0.34], F);
      addPart(parts, 'box', COL.lantern, [0.45, 1.09, 0.82], null, [0.28, 0.28, 0.28], F);
      addPart(parts, 'cyl', COL.terracotta, [-1.35, 0.17, 0.8], null, [0.45, 0.34, 0.45], F);
      addPart(parts, 'sphere', COL.leaf, [-1.35, 0.55, 0.8], null, [0.646, 0.646, 0.646], F);
    } else if (type === 'cafe') {
      shadow(1.55);
      const tx = 1.05, tz = 0.35;
      addPart(parts, 'cyl', COL.iron, [tx, 0.39, tz], null, [0.19, 0.78, 0.19], F);
      addPart(parts, 'cyl', COL.white, [tx, 0.8, tz], null, [1.36, 0.09, 1.36], F);
      addPart(parts, 'cyl', COL.wood, [tx, 1.25, tz], null, [0.13, 2.3, 0.13], F);
      addPart(parts, 'cone', accent, [tx, 2.48, tz], null, [2.7, 0.55, 2.7], F);
      addPart(parts, 'cyl', COL.white, [tx - 0.22, 0.92, tz + 0.15], null, [0.16, 0.16, 0.16], F);
      addPart(parts, 'box', COL.wood, [0, 0.46, -0.08], null, [0.78, 0.1, 0.72], F);
      addPart(parts, 'box', COL.wood, [0, 0.9, -0.42], null, [0.78, 0.85, 0.1], F);
    } else if (type === 'station') {
      shadow(1.4);
      addPart(parts, 'cyl', COL.iron, [-1.05, 1.15, -0.1], null, [0.13, 2.3, 0.13], F);
      addPart(parts, 'cyl', COL.signBlue, [-1.05, 2.25, -0.1], [Math.PI / 2, 0, 0], [0.64, 0.06, 0.64], F);
      addPart(parts, 'cyl', COL.white, [-1.05, 2.25, -0.1], [Math.PI / 2, 0, 0], [0.46, 0.072, 0.46], F);
      addPart(parts, 'box', COL.wood, [0.4, 0.45, -0.65], null, [1.85, 0.12, 0.56], F);
      addPart(parts, 'box', COL.wood, [0.4, 0.75, -0.9], null, [1.85, 0.44, 0.09], F);
    } else if (type === 'bench_reader') {
      shadow(1.45);
      addPart(parts, 'box', COL.wood, [0, 0.46, -0.05], null, [1.85, 0.12, 0.56], F);
      addPart(parts, 'box', COL.wood, [0, 0.78, -0.32], null, [1.85, 0.44, 0.09], F);
      for (const lx of [-0.74, 0.74]) {
        addPart(parts, 'box', COL.iron, [lx, 0.23, -0.05], null, [0.1, 0.45, 0.46], F);
      }
      addPart(parts, 'cyl', COL.terracotta, [1.22, 0.17, -0.05], null, [0.45, 0.34, 0.45], F);
      addPart(parts, 'sphere', COL.sakura, [1.22, 0.52, -0.05], null, [0.612, 0.612, 0.612], F);
    } else {
      // Sakura Spot: mini blooming cherry tree + stone lantern.
      shadow(1.6);
      addPart(parts, 'cyl', COL.woodDark, [-1.15, 0.95, -0.45], null, [0.28, 1.9, 0.28], F);
      addPart(parts, 'sphere', COL.sakura, [-1.15, 2.25, -0.45], null, [1.7, 1.7, 1.7], F);
      addPart(parts, 'sphere', COL.sakuraLight, [-0.6, 1.95, -0.2], null, [1.224, 1.224, 1.224], F);
      addPart(parts, 'box', COL.white, [1.05, 0.48, -0.3], null, [0.34, 0.95, 0.34], F);
      addPart(parts, 'basicSphere', COL.lantern, [1.05, 1.12, -0.3], null, [0.352, 0.352, 0.352], F);
    }
  }
  function pickOutdoorActivity(cfg, vignetteType) {
    let h = 0;
    const id = cfg.id || '';
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    if (vignetteType === 'stall') return { kind: 'counter', motion: 'stir' };
    if (vignetteType === 'shop') return { kind: 'counter', motion: 'fold' };
    if (vignetteType === 'cafe') return { kind: ['sit_coffee', 'sit_read', 'stand_chat', 'sit_phone'][h % 4] };
    // Cycle 292: the commuter you ask to let you pass and the
    // passerby you ask for directions are on their feet in the
    // street — sitting them on the station bench contradicted
    // the conversation (user report).
    if (/excuse-me|direction|tour-guide/.test(cfg.refId || '')) return { kind: 'stand_phone' };
    if (vignetteType === 'station') return { kind: ['sit_phone', 'stand_phone', 'sit_call', 'stand_lean'][h % 4] };
    if (vignetteType === 'bench_reader') return { kind: ['sit_read', 'sit_phone', 'sit_coffee', 'sit_call'][h % 4] };
    return { kind: ['stand_photo', 'stand_chat', 'stand_lean', 'stand_stretch', 'stand_phone'][h % 5] };
  }

  function buildOutdoorPropParts(kind, parts, propNode) {
    const N = { node: propNode };
    if (kind.endsWith('_phone') || kind.endsWith('_call') || kind === 'stand_photo') {
      addPart(parts, 'box', COL.dark, [0, 0, 0], null, [0.17, 0.3, 0.035], N);
      addPart(parts, 'box', COL.screen, [0, 0, 0.02], null, [0.13, 0.24, 0.01], N);
    } else if (kind === 'sit_read') {
      addPart(parts, 'box', COL.book, [0, 0, 0], null, [0.38, 0.06, 0.28], N);
      addPart(parts, 'box', COL.white, [0, 0.025, 0], null, [0.34, 0.04, 0.24], N);
    } else if (kind === 'sit_coffee') {
      addPart(parts, 'cyl', COL.white, [0, 0, 0], null, [0.184, 0.184, 0.184], N);
    }
  }

  // Rig nodes (plain Groups, no meshes) carry the animation
  // hierarchy; visible parts are instanced descriptors attached
  // to those nodes or fixed at the spawn transform.
  function buildNpcModel(cfg, completed, vignetteType, parts) {
    const root = new THREE.Group();
    root.position.set(cfg.x, 0, cfg.z);
    root.rotation.y = Math.atan2(-cfg.x, -cfg.z);
    const fixed = { x: cfg.x, z: cfg.z, yaw: root.rotation.y };

    buildVignetteParts(vignetteType, cfg.outfit, parts, fixed);

    const activity = pickOutdoorActivity(cfg, vignetteType);
    const isSeated = activity.kind.startsWith('sit_');
    const dynParts = [];
    const dyn = (pool, color, pos, rot, scale, node) => {
      const p = addPart(parts, pool, color, pos, rot, scale, { node });
      dynParts.push(p);
      return p;
    };

    const charGroup = new THREE.Group();
    if (vignetteType === 'station' && isSeated) charGroup.position.set(0.4, 0, -0.6);
    root.add(charGroup);
    dyn('shadow', null, [0, 0.04, 0], [-Math.PI / 2, 0, 0], [1.1, 1.1, 1], charGroup);

    const legScale = [0.205, 0.68, 0.205];
    if (isSeated) {
      dyn('cyl', COL.pants, [-0.13, 0.48, 0.22], [Math.PI / 2.2, 0, 0], legScale, charGroup);
      const cross = activity.kind === 'sit_relax' || activity.kind === 'sit_read';
      dyn('cyl', COL.pants, [cross ? 0.05 : 0.13, 0.48, 0.22],
        [Math.PI / 2.2, 0, cross ? 0.35 : 0], legScale, charGroup);
    } else {
      dyn('cyl', COL.pants, [-0.12, 0.34, 0], [0, 0, activity.kind === 'stand_lean' ? 0.14 : 0], legScale, charGroup);
      dyn('cyl', COL.pants, [0.12, 0.34, activity.kind === 'stand_lean' ? 0.1 : 0], null, legScale, charGroup);
    }

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = isSeated ? 0.88 : 1.04;
    charGroup.add(bodyGroup);

    const outfit = cfg.outfit || 0x38bdf8;
    dyn('torso', outfit, [0, 0, 0], null, [1, 1, 1], bodyGroup);

    const armL = new THREE.Group();
    armL.position.set(-0.34, 0.08, 0);
    const armR = new THREE.Group();
    armR.position.set(0.34, 0.08, 0);
    bodyGroup.add(armL, armR);
    dyn('cyl', outfit, [0, 0, 0], null, [0.17, 0.49, 0.17], armL);
    dyn('cyl', outfit, [0, 0, 0], null, [0.17, 0.49, 0.17], armR);

    const headGroup = new THREE.Group();
    headGroup.position.y = 0.68;
    bodyGroup.add(headGroup);
    dyn('sphere', COL.skin, [0, 0, 0], null, [0.6, 0.6, 0.6], headGroup);
    const eyeLPart = dyn('sphere', COL.dark, [-0.1, 0.02, 0.27], null, [0.072, 0.072, 0.072], headGroup);
    const eyeRPart = dyn('sphere', COL.dark, [0.1, 0.02, 0.27], null, [0.072, 0.072, 0.072], headGroup);

    const hairColor = cfg.type === 'anime' ? (cfg.outfit || 0x3b2f2f) : 0x3d2c2e;
    dyn('hair', hairColor, [0, 0.04, 0], null, [1, 1, 1], headGroup);

    if (cfg.hat === 'cap') {
      dyn('cyl', COL.dark, [0, 0.28, 0], null, [0.55, 0.14, 0.55], headGroup);
    } else if (cfg.hat === 'chef') {
      dyn('cyl', COL.white, [0, 0.4, 0], null, [0.48, 0.34, 0.48], headGroup);
    } else if (cfg.hat === 'beret') {
      dyn('cyl', COL.beret, [0.05, 0.3, 0], [0, 0, -0.2], [0.55, 0.14, 0.55], headGroup);
    } else if (cfg.hat === 'glasses') {
      dyn('box', COL.dark, [0, 0.02, 0.28], null, [0.4, 0.11, 0.08], headGroup);
    }

    let prop = null;
    const propKinds = ['sit_read', 'sit_coffee'];
    if (activity.kind.endsWith('_phone') || activity.kind.endsWith('_call') ||
        activity.kind === 'stand_photo' || propKinds.includes(activity.kind)) {
      prop = new THREE.Group();
      bodyGroup.add(prop);
      const before = parts.length;
      buildOutdoorPropParts(activity.kind, parts, prop);
      for (let i = before; i < parts.length; i++) dynParts.push(parts[i]);
    }

    const ringColor = completed ? 0x5f9e6e : (cfg.type === 'anime' ? 0xd98aa0 : 0xe9b44c);
    const ringPart = addPart(parts, 'ring', ringColor, [0, 0.06, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], { fixed });
    const gemPart = dyn('gem', ringColor, [0, 2.68, 0], null, [1, 1, 1], root);

    return {
      root, charGroup, bodyGroup, headGroup, armL, armR, prop,
      eyeLPart, eyeRPart, ringPart, gemPart, dynParts,
      activity, isSeated,
      baseY: isSeated ? 0.88 : 1.04, baseCharX: charGroup.position.x,
      baseYaw: root.rotation.y
    };
  }
  function animateOutdoorNpc(n, dt, time, player) {
    const m = n.model;
    const dx = player.x - n.x;
    const dz = player.z - n.z;
    const dist = Math.hypot(dx, dz);
    const attendTarget = dist < 7 ? Math.min(1, (7 - dist) / 3.5) : 0;
    n.attend = (n.attend || 0) + (attendTarget - (n.attend || 0)) * Toon.rateDampFactor(4, dt);
    const a = n.attend;
    const t = time + n.phase * 3.1;
    const kind = m.activity.kind;
    const P = {
      armLx: 0.08, armLz: 0.14, armRx: 0.08, armRz: -0.14,
      headX: 0, headY: Math.sin(t * 0.45) * 0.22,
      bodyX: 0, bodyZ: Math.sin(t * 0.8) * 0.02, bob: Math.sin(t * 2.4) * 0.03,
      charX: 0, propPos: null, propRotX: 0
    };
    const cyc = (period, from, to) => {
      const u = ((t % period) + period) % period / period;
      if (u < from || u > to) return 0;
      return Math.sin(((u - from) / (to - from)) * Math.PI);
    };
    if (kind === 'counter') {
      P.bodyX = 0.14; P.headX = 0.3; P.headY = Math.sin(t * 0.6) * 0.3;
      P.charX = Math.sin(t * 0.35) * 0.5;
      if (m.activity.motion === 'stir') {
        P.armRx = -0.95 + Math.sin(t * 3.4) * 0.22;
        P.armRz = -0.25 + Math.cos(t * 3.4) * 0.22;
        P.armLx = -0.55;
      } else {
        const f = Math.sin(t * 1.9);
        P.armLx = -0.8; P.armRx = -0.8;
        P.armLz = 0.55 + f * 0.4; P.armRz = -0.55 - f * 0.4;
      }
    } else if (kind === 'sit_read') {
      P.armLx = -0.85; P.armRx = -0.85; P.armLz = 0.32; P.armRz = -0.32;
      P.headX = 0.42; P.headY = Math.sin(t * 0.7) * 0.12;
      P.armRx -= cyc(6.5, 0.85, 1) * 0.55;
      P.propPos = [0, -0.12, 0.38]; P.propRotX = 0.5;
    } else if (kind === 'sit_phone' || kind === 'stand_phone') {
      P.armLx = -0.95; P.armRx = -0.95; P.armLz = 0.3; P.armRz = -0.3;
      P.headX = 0.46 - cyc(9, 0.82, 1) * 0.42;
      P.armRx += Math.sin(t * 13) * 0.03;
      P.propPos = [0, 0.02, 0.42]; P.propRotX = -0.35;
    } else if (kind === 'sit_call') {
      P.armRx = -2.35; P.armRz = -0.55;
      P.armLx = -0.5 + Math.sin(t * 2.2) * 0.3; P.armLz = 0.4;
      P.headY = Math.sin(t * 1.1) * 0.25;
      P.bob += cyc(8, 0.6, 0.85) * Math.abs(Math.sin(t * 10)) * 0.035;
      P.propPos = [0.34, 0.66, 0.08];
    } else if (kind === 'sit_coffee') {
      const sip = cyc(6, 0.55, 0.9);
      P.armRx = -0.55 - sip * 1.25; P.armRz = -0.25;
      P.armLx = -0.3; P.headX = 0.18 - sip * 0.38;
      P.propPos = [0.3, -0.28 + sip * 0.78, 0.34 - sip * 0.1];
    } else if (kind === 'sit_relax') {
      const stretch = cyc(11, 0.8, 1);
      P.bodyX = -0.13 + stretch * 0.1;
      P.armLx = -0.45 - stretch * 2.1; P.armRx = -0.45 - stretch * 2.1;
      P.armLz = 0.5; P.armRz = -0.5;
      P.headX = 0.12 - stretch * 0.3; P.bob = Math.sin(t * 1.6) * 0.022;
      P.headY = Math.sin(t * 0.4) * 0.4; // watching the street
    } else if (kind === 'stand_photo') {
      const shot = cyc(7, 0.3, 0.75);
      P.armLx = -0.4 - shot * 1.15; P.armRx = -0.4 - shot * 1.15;
      P.armLz = 0.3; P.armRz = -0.3;
      P.headX = 0.15 - shot * 0.2; P.headY = Math.sin(t * 0.5) * 0.35;
      P.propPos = [0, -0.15 + shot * 0.62, 0.42];
    } else if (kind === 'stand_chat') {
      P.armLx = -0.55 + Math.sin(t * 2.6) * 0.35;
      P.armRx = -0.55 + Math.cos(t * 2.3) * 0.35;
      P.armLz = 0.45; P.armRz = -0.45;
      P.headX = Math.sin(t * 2.6) * 0.09; P.headY = Math.sin(t * 0.9) * 0.3;
      P.bob += cyc(7, 0.55, 0.8) * Math.abs(Math.sin(t * 11)) * 0.04;
    } else if (kind === 'stand_lean') {
      P.bodyZ = 0.13; P.armLx = -0.55; P.armRx = -0.55;
      P.armLz = 0.62; P.armRz = -0.62;
      P.headX = 0.1; P.headY = Math.sin(t * 0.4) * 0.45;
      P.bob = Math.sin(t * 2.1) * 0.018;
    } else if (kind === 'stand_stretch') {
      const side = Math.sin(t * 1.15);
      P.armLx = -2.6 + side * 0.5; P.armRx = -2.6 - side * 0.5;
      P.armLz = 0.35; P.armRz = -0.35;
      P.bodyZ = side * 0.14; P.headX = -0.2;
      P.bob = Math.abs(Math.sin(t * 2.3)) * 0.045;
    }

    const isKeeper = kind === 'counter';
    const G = {
      armLx: m.isSeated ? -0.4 : 0.08, armLz: 0.16,
      armRx: m.isSeated ? -1.7 : 2.25,
      armRz: (m.isSeated ? -0.3 : -0.25) + Math.sin(time * 8 + n.phase) * 0.32,
      headX: isKeeper ? 0.3 : 0.02, headY: 0,
      bodyX: isKeeper ? 0.32 + Math.sin(t * 2.2) * 0.1 : 0.06, bodyZ: 0,
      bob: Math.abs(Math.sin(time * 4 + n.phase)) * 0.025, charX: 0
    };
    if (isKeeper) { G.armRx = -0.5; G.armRz = -0.2; }
    const mix = (k) => P[k] * (1 - a) + G[k] * a;
    const damp = Toon.rateDampFactor(8, dt);
    const setRot = (obj, axis, target) => { obj.rotation[axis] += (target - obj.rotation[axis]) * damp; };
    setRot(m.armL, 'x', mix('armLx')); setRot(m.armL, 'z', mix('armLz'));
    setRot(m.armR, 'x', mix('armRx')); setRot(m.armR, 'z', mix('armRz'));
    setRot(m.bodyGroup, 'x', mix('bodyX')); setRot(m.bodyGroup, 'z', mix('bodyZ'));
    m.bodyGroup.position.y = m.baseY + mix('bob');
    m.charGroup.position.x = m.baseCharX + P.charX * (1 - a);

    if (m.baseYaw === undefined) m.baseYaw = m.root.rotation.y;
    if (!m.isSeated) {
      const playerYaw = Math.atan2(dx, dz);
      let diff = playerYaw - m.baseYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const targetYaw = m.baseYaw + diff * a * 0.9;
      let cur = targetYaw - m.root.rotation.y;
      while (cur > Math.PI) cur -= Math.PI * 2;
      while (cur < -Math.PI) cur += Math.PI * 2;
      m.root.rotation.y += cur * Toon.rateDampFactor(5, dt);
    }
    let headYaw = P.headY * (1 - a);
    if (a > 0.02) {
      let rel = Math.atan2(dx, dz) - m.root.rotation.y;
      while (rel > Math.PI) rel -= Math.PI * 2;
      while (rel < -Math.PI) rel += Math.PI * 2;
      headYaw += Math.max(-0.75, Math.min(0.75, rel)) * a;
    }
    setRot(m.headGroup, 'y', headYaw);
    setRot(m.headGroup, 'x', mix('headX'));

    const blink = ((time * 0.9 + n.phase * 2.7) % 3.4) > 3.28 ? 0.12 : 1;
    m.eyeLPart.scale[1] = 0.072 * blink;
    m.eyeRPart.scale[1] = 0.072 * blink;

    if (m.prop && P.propPos) {
      m.prop.position.set(P.propPos[0], P.propPos[1] - a * 0.12, P.propPos[2]);
      m.prop.rotation.x = P.propRotX || 0;
    }
    m.gemPart.rot[1] += dt * 2.2;
    m.gemPart.pos[1] = 2.68 + Math.sin(time * 3.0 + n.phase) * 0.1;
    syncNpcInstances(m);
  }

  function buildGpsVisuals(parentGroup) {
    const arrowGroup = new THREE.Group();
    // Cycle 74: the old solid cone read as a yellow party hat on the
    // protagonist in captures. A smaller, flattened amber chevron
    // floating higher reads as a direction cue, not headwear.
    const cone = Toon.makeOutlinedMesh(
      new THREE.ConeGeometry(0.2, 0.62, 4),
      0xe9b44c,
      { emissive: 0xd99a35, emissiveIntensity: 0.18 },
      1.08
    );
    cone.rotation.x = Math.PI / 2;
    cone.scale.set(1, 1, 0.45);
    arrowGroup.add(cone);
    arrowGroup.visible = false;
    parentGroup.add(arrowGroup);
    gpsArrow = arrowGroup;

    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.95, 42, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xe9b44c, transparent: true, opacity: 0.15, side: THREE.DoubleSide })
    );
    beacon.visible = false;
    parentGroup.add(beacon);
    gpsBeacon = beacon;
  }

  function spawnNpcs(worldGroup, fxLayer, npcList, study, shops) {
    if (npcGroup && npcGroup.parent) npcGroup.parent.remove(npcGroup);
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);

    npcGroup = new THREE.Group();
    worldGroup.add(npcGroup);
    buildGpsVisuals(npcGroup);

    labelLayer = document.createElement('div');
    labelLayer.id = 'npc-label-layer';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:6;overflow:hidden;';
    fxLayer.appendChild(labelLayer);

    const mapApi = window.ShibuyaMap;
    shopsList = shops || [];
    outdoorNpcs = [];
    const allParts = [];

    npcs = (npcList || []).map((cfg, idx) => {
      const completed = isNpcCompleted(cfg, study);
      // Indoor NPCs live INSIDE their 3D shop — do NOT stand them out on the street!
      if (cfg.shopId) {
        return { ...cfg, completed, isIndoor: true };
      }

      let x = cfg.x, z = cfg.z;
      if (mapApi && mapApi.findSidewalkPos) {
        const safe = mapApi.findSidewalkPos(x, z, 18);
        x = safe.x;
        z = safe.z;
      } else if (mapApi && mapApi.resolveCollision) {
        const safe = mapApi.resolveCollision(x, z, 1.8);
        x = safe.x;
        z = safe.z;
      }
      const vignetteType = pickVignetteType(cfg, idx);
      const model = buildNpcModel({ ...cfg, x, z }, completed, vignetteType, allParts);
      npcGroup.add(model.root);

      const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
      const labelEl = document.createElement('div');
      labelEl.className = `world-marker interactive-marker npc-bubble ${cfg.type === 'anime' ? 'anime' : 'keigo'}${completed ? ' done' : ''}`;
      labelEl.innerHTML = `<span class="nb-ico">${ico(completed ? 'check' : (cfg.type === 'anime' ? 'film' : 'mic'))}</span><span class="nb-name">${cfg.name}</span><span class="nb-title">${cfg.title}</span>`;
      labelEl.style.display = 'none';
      labelLayer.appendChild(labelEl);

      const entry = { ...cfg, x, z, isIndoor: false, vignetteType, phase: idx * 0.7, completed, model, labelEl };
      labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract(entry);
        }
      });
      outdoorNpcs.push(entry);
      return entry;
    });

    // Cycle 339: batch every outdoor NPC part into shared pools.
    buildNpcPools(npcGroup, allParts);
    for (const n of outdoorNpcs) syncNpcInstances(n.model);

    shopMembers = {};
    for (const n of npcs) {
      if (!n.shopId) continue;
      (shopMembers[n.shopId] = shopMembers[n.shopId] || []).push(n);
    }

    // Create floating door badges for all 15 enterable Shibuya shops!
    shopMarkers = shopsList.map((s) => {
      const el = document.createElement('div');
      el.className = 'world-marker interactive-marker shop-door-badge';
      el.style.display = 'none';
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'shop_door', shop: s });
        }
      });
      labelLayer.appendChild(el);
      return { shop: s, el };
    });
    refreshCompletionStates(study);

    return npcs;
  }

  function refreshCompletionStates(study) {
    let doneCount = 0;
    for (const n of npcs) {
      const done = isNpcCompleted(n, study);
      if (done) doneCount++;
      if (done !== n.completed) {
        n.completed = done;
        if (!n.isIndoor && n.model) {
          const col = done ? 0x5f9e6e : (n.type === 'anime' ? 0xd98aa0 : 0xe9b44c);
          if (npcInst) {
            _col.setHex(col);
            npcInst.ring.setColorAt(n.model.ringPart.slot, _col);
            npcInst.gem.setColorAt(n.model.gemPart.slot, _col);
            if (npcInst.ring.instanceColor) npcInst.ring.instanceColor.needsUpdate = true;
            if (npcInst.gem.instanceColor) npcInst.gem.instanceColor.needsUpdate = true;
          }
          n.labelEl.classList.toggle('done', done);
          const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
          n.labelEl.innerHTML = `<span class="nb-ico">${ico(done ? 'check' : (n.type === 'anime' ? 'film' : 'mic'))}</span><span class="nb-name">${n.name}</span><span class="nb-title">${n.title}</span>`;
        }
      }
    }

    // Update shop door progress badges (e.g. "🚪 🍜 시부야 라멘집 (1/3)")
    for (const sm of shopMarkers) {
      const members = npcs.filter((n) => n.shopId === sm.shop.id);
      const doneInShop = members.filter((n) => n.completed).length;
      const allDone = members.length > 0 && doneInShop === members.length;
      sm.el.classList.toggle('done', allDone);
      const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
      // Cycle 567 (play audit): outdoor door badge carries the same
      // !/? quest marker as the giver NPC inside, so the player can
      // see which shop holds a request/report without entering each.
      const questMark = window.KotobaRpg && window.KotobaRpg.questMarkHtml
        ? window.KotobaRpg.questMarkHtml(sm.shop.id) : '';
      sm.el.innerHTML = `<span class="nb-ico">${ico(allDone ? 'check' : 'door')}</span><span class="nb-name">${sm.shop.nameKo}</span><span class="nb-title">${doneInShop}/${members.length}명</span>${questMark}`;
    }

    return { done: doneCount, total: npcs.length };
  }

  function setWaypoint(target) {
    waypoint = target || null;
    if (gpsBeacon) {
      if (waypoint) {
        gpsBeacon.position.set(waypoint.x, 21, waypoint.z);
        gpsBeacon.visible = true;
      } else {
        gpsBeacon.visible = false;
      }
    }
    if (gpsArrow) gpsArrow.visible = !!waypoint;
    window.dispatchEvent(new CustomEvent('kotoba:waypoint-changed', { detail: waypoint }));
  }

  function update(dt, time, player, projectToScreen, hideLabels) {
    let nearest = null;
    let bestD = 6.2;
    let nearestShop = null;
    let bestShopD = 5.4;
    const visibleCandidates = [];

    for (const n of outdoorNpcs) {
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 48) animateOutdoorNpc(n, dt, time, player);

      if (dist < bestD) { bestD = dist; nearest = n; }
      if (!hideLabels && dist < 34) visibleCandidates.push({ el: n.labelEl, x: n.x, y: 3.15, z: n.z, dist });
      else n.labelEl.style.display = 'none';
    }

    // Check proximity to all 15 enterable shop doors!
    for (const sm of shopMarkers) {
      const s = sm.shop;
      const dist = Math.hypot(player.x - s.doorX, player.z - s.doorZ);
      if (dist < bestShopD) {
        bestShopD = dist;
        nearestShop = s;
      }
      if (!hideLabels && dist < 44) {
        visibleCandidates.push({ el: sm.el, x: s.doorX, y: 4.9, z: s.doorZ, dist });
      } else {
        sm.el.style.display = 'none';
      }
    }

    visibleCandidates.sort((a, b) => a.dist - b.dist);
    // Cycle 73 label declutter: far labels shrink to dots and a pill
    // that would overlap a nearer pill collapses to a dot too.
    const placed = [];
    let shown = 0;
    for (const c of visibleCandidates) {
      if (shown >= 7) { c.el.style.display = 'none'; continue; }
      const p = projectToScreen(new THREE.Vector3(c.x, c.y, c.z));
      if (!p.visible) { c.el.style.display = 'none'; continue; }
      const far = c.dist >= 13;
      const clash = !far && placed.some((q) => Math.abs(q.x - p.x) < 132 && Math.abs(q.y - p.y) < 36);
      c.el.classList.toggle('marker-far', far || clash);
      if (!far && !clash) placed.push({ x: p.x, y: p.y });
      c.el.style.display = 'flex';
      c.el.style.left = p.x + 'px';
      c.el.style.top = p.y + 'px';
      shown++;
    }

    let waypointDist = null;
    if (waypoint && gpsArrow) {
      const wdx = waypoint.x - player.x;
      const wdz = waypoint.z - player.z;
      waypointDist = Math.round(Math.hypot(wdx, wdz));
      gpsArrow.position.set(player.x, 3.25 + Math.sin(time * 3.5) * 0.06, player.z);
      gpsArrow.rotation.y = Math.atan2(wdx, wdz);
      gpsArrow.visible = !hideLabels;
      if (waypointDist < 6) setWaypoint(null);
    }

    return { nearest, nearestShop, waypointDist };
  }

  function hideAllLabels() {
    for (const n of outdoorNpcs) n.labelEl.style.display = 'none';
    for (const sm of shopMarkers) sm.el.style.display = 'none';
  }

  // Storybook Circular Radar (A Day Out aesthetic!)
  function drawRadar(ctx, w, h, player, camYaw, specialSpots) {
    const mapApi = window.ShibuyaMap;
    const base = mapApi && mapApi.getMinimapBase ? mapApi.getMinimapBase() : null;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#c9e6a8';
    ctx.fillRect(0, 0, w, h);

    const viewMeters = 145;
    const scale = w / viewMeters;
    const cx = w / 2, cy = h / 2;

    if (base) {
      const bSize = base.width;
      const pxPerM = bSize / span;
      const srcCenterX = (player.x + halfSize) * pxPerM;
      const srcCenterY = (player.z + halfSize) * pxPerM;
      const srcSpan = viewMeters * pxPerM;
      ctx.drawImage(base, srcCenterX - srcSpan / 2, srcCenterY - srcSpan / 2, srcSpan, srcSpan, 0, 0, w, h);
    }

    if (waypoint) {
      const wx = cx + (waypoint.x - player.x) * scale;
      const wy = cy + (waypoint.z - player.z) * scale;
      ctx.save();
      ctx.strokeStyle = '#e76f51';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(wx, wy); ctx.stroke();
      ctx.restore();
      const onMap = wx >= 8 && wx <= w - 8 && wy >= 8 && wy <= h - 8;
      if (onMap) {
        ctx.strokeStyle = '#e76f51';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(wx, wy, 5.5, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = '#e76f51';
        ctx.beginPath(); ctx.arc(wx, wy, 2.2, 0, Math.PI * 2); ctx.fill();
      } else {
        // Off-map destination: clamp a diamond "!" pin to the radar edge
        // so direction stays readable instead of the ring being clipped.
        const px = Math.max(10, Math.min(w - 10, wx));
        const py = Math.max(10, Math.min(h - 10, wy));
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = '#e76f51';
        ctx.strokeStyle = '#fffdf7';
        ctx.lineWidth = 1.6;
        ctx.fillRect(-6, -6, 12, 12);
        ctx.strokeRect(-6, -6, 12, 12);
        ctx.restore();
        ctx.fillStyle = '#fffdf7';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('!', px, py + 0.5);
      }
    }

    // Draw 15 Enterable Shop Pins (warm cozy house squares) + 7 Outdoor NPC dots!
    for (const s of shopsList) {
      const rx = cx + (s.doorX - player.x) * scale;
      const ry = cy + (s.doorZ - player.z) * scale;
      if (rx < -6 || rx > w + 6 || ry < -6 || ry > h + 6) continue;
      const members = shopMembers[s.id] || [];
      const allDone = members.length > 0 && members.every((n) => n.completed);
      ctx.fillStyle = allDone ? '#2f9e44' : (s.accentHex || '#f59e0b');
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 1.4;
      ctx.fillRect(rx - 4, ry - 4, 8, 8);
      ctx.strokeRect(rx - 4, ry - 4, 8, 8);
    }

    for (const n of outdoorNpcs) {
      const rx = cx + (n.x - player.x) * scale;
      const ry = cy + (n.z - player.z) * scale;
      if (rx < -4 || rx > w + 4 || ry < -4 || ry > h + 4) continue;
      ctx.fillStyle = n.completed ? '#2f9e44' : (n.type === 'anime' ? '#ff5c8a' : '#f59e0b');
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(rx, ry, n.completed ? 2.6 : 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    (specialSpots || []).forEach((sp) => {
      const rx = cx + (sp.x - player.x) * scale;
      const ry = cy + (sp.z - player.z) * scale;
      if (rx < -6 || rx > w + 6 || ry < -6 || ry > h + 6) return;
      ctx.fillStyle = '#e63946';
      ctx.fillRect(rx - 3, ry - 3, 6, 6);
    });

    // Player cute circular pin with direction arrow
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-camYaw);
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -7);
    ctx.lineTo(5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function renderFullMapCanvas(canvas, player, stampSpots) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const mapApi = window.ShibuyaMap;
    const base = mapApi && mapApi.getFullMapBase ? mapApi.getFullMapBase() : null;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;
    const toPx = (v) => ((v + halfSize) / span) * w;

    ctx.fillStyle = '#c9e6a8';
    ctx.fillRect(0, 0, w, h);
    if (base) ctx.drawImage(base, 0, 0, w, h);

    // Draw 15 Enterable Shop Pins + 7 Outdoor NPC pins on Full Map!
    for (const s of shopsList) {
      const x = toPx(s.doorX), y = toPx(s.doorZ);
      const members = shopMembers[s.id] || [];
      const allDone = members.length > 0 && members.every((n) => n.completed);
      ctx.fillStyle = allDone ? '#2f9e44' : (s.accentHex || '#f59e0b');
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 2;
      ctx.fillRect(x - 6, y - 6, 12, 12);
      ctx.strokeRect(x - 6, y - 6, 12, 12);
    }
    for (const n of outdoorNpcs) {
      const x = toPx(n.x), y = toPx(n.z);
      ctx.fillStyle = n.completed ? '#2f9e44' : (n.type === 'anime' ? '#ff5c8a' : '#f59e0b');
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(x, y, waypoint && waypoint.id === n.id ? 7 : 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cycle 116: city stamp spots as diamonds (shops are squares,
    // NPCs are circles). Amber = missing, matcha = revisit reward
    // available today, muted green = already visited today.
    for (const spot of (stampSpots || [])) {
      if (!spot || spot.zone !== 'city') continue;
      const x = toPx(spot.x), y = toPx(spot.z);
      const selected = waypoint && waypoint.id === 'stamp_' + spot.id;
      const r = selected ? 8 : 6;
      ctx.fillStyle = spot.status === 'revisit' ? '#4c956c'
        : spot.status === 'today' ? '#9db8a4' : '#e9a13b';
      ctx.strokeStyle = '#fffdf7';
      ctx.lineWidth = selected ? 2.6 : 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y - r);
      ctx.lineTo(x + r, y);
      ctx.lineTo(x, y + r);
      ctx.lineTo(x - r, y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (spot.status === 'today') {
        ctx.strokeStyle = '#fffdf7';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(x - 2.6, y);
        ctx.lineTo(x - 0.8, y + 2.2);
        ctx.lineTo(x + 3, y - 2.4);
        ctx.stroke();
      }
    }

    if (waypoint) {
      ctx.save();
      ctx.strokeStyle = '#e76f51';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toPx(player.x), toPx(player.z));
      ctx.lineTo(toPx(waypoint.x), toPx(waypoint.z));
      ctx.stroke();
      ctx.restore();
    }

    const px = toPx(player.x), py = toPx(player.z);
    ctx.save();
    ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
    ctx.beginPath(); ctx.arc(px, py, 14, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(px, py, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = '800 13px system-ui, -apple-system, sans-serif';
    const meTxt = (window.KotobaI18n && window.KotobaI18n.t) ? window.KotobaI18n.t('나') : '나';
    const tw = ctx.measureText(meTxt).width;
    const bw = tw + 12, bh = 20;
    const bx = Math.max(6, Math.min(w - bw - 6, px - bw / 2));
    const by = Math.max(6, py - bh - 10);
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect ? ctx.roundRect(bx, by, bw, bh, 10) : ctx.rect(bx, by, bw, bh);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(meTxt, bx + bw / 2, by + bh / 2 + 0.5);
    ctx.restore();
  }

  function findNpcAtMapClick(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mapApi = window.ShibuyaMap;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;
    const mx = ((clientX - rect.left) / rect.width) * span - halfSize;
    const mz = ((clientY - rect.top) / rect.height) * span - halfSize;
    let best = null, bestD = 18;
    for (const n of npcs) {
      const d = Math.hypot(n.x - mx, n.z - mz);
      if (d < bestD) { bestD = d; best = n; }
    }
    return best;
  }

  function findShopAtMapClick(canvas, clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mapApi = window.ShibuyaMap;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;
    const mx = ((clientX - rect.left) / rect.width) * span - halfSize;
    const mz = ((clientY - rect.top) / rect.height) * span - halfSize;
    let best = null, bestD = 18;
    for (const s of shopsList) {
      const d = Math.hypot(s.doorX - mx, s.doorZ - mz);
      if (d < bestD) { bestD = d; best = s; }
    }
    return best;
  }

  window.ShibuyaNpcs = {
    spawnNpcs,
    refreshCompletionStates,
    update,
    hideAllLabels,
    setWaypoint,
    getWaypoint: () => waypoint,
    getAll: () => npcs,
    getNpcById: (id) => npcs.find((n) => n.id === id) || null,
    getShops: () => shopsList,
    drawRadar,
    renderFullMapCanvas,
    findNpcAtMapClick,
    findShopAtMapClick,
    getInstStats
  };
})();
