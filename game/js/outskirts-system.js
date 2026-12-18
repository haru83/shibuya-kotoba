(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  const Assets = window.ShibuyaAssets;
  const RpgData = window.KotobaRpgData;

  let active = false;
  let labelLayer = null;
  let nodes = [];
  let mobs = [];
  let lootOrbs = [];
  let portals = [];
  let colliders = [];

  function makeForestGroundTexture() {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#7ec879';
    ctx.fillRect(0, 0, 512, 512);
    // Soft sun-dappled meadow patches
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(155, 224, 134, 0.45)' : 'rgba(92, 168, 96, 0.32)';
      ctx.beginPath();
      ctx.arc((i * 89) % 512, (i * 137) % 512, 22 + (i % 5) * 10, 0, Math.PI * 2);
      ctx.fill();
    }
    // Central stone shrine path (North-South)
    ctx.fillStyle = '#e6dec8';
    ctx.fillRect(222, 0, 68, 512);
    ctx.fillStyle = '#cfc5ab';
    for (let y = 8; y < 512; y += 26) {
      ctx.fillRect(228, y, 25, 18);
      ctx.fillRect(259, y + 8, 25, 18);
    }
    // East-West clearing path
    ctx.fillStyle = '#e6dec8';
    ctx.fillRect(80, 236, 352, 44);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeMobVisual(mobDef) {
    const group = new THREE.Group();
    const grad = Toon.getToonGradient();

    // Instant fallback silhouette while GLB resolves
    const fb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshToonMaterial({ color: mobDef.color || 0x475569, gradientMap: grad })
    );
    fb.position.y = 0.55;
    group.add(fb);

    // Shadow disc
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(mobDef.radius || 0.72, 14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    group.add(sh);

    // Telegraph ring (red warning circle on floor during charge attacks)
    const teleMat = new THREE.MeshBasicMaterial({ color: 0xff2a7a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const tele = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.5, 24), teleMat);
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.06;
    group.add(tele);

    const modelHolder = new THREE.Group();
    modelHolder.scale.setScalar(mobDef.scale || 1.0);
    group.add(modelHolder);

    if (Assets && mobDef.model) {
      Assets.loadAsset(mobDef.model).then((tpl) => {
        if (!tpl || !group.parent) return;
        fb.visible = false;
        modelHolder.add(tpl.clone(true));
      });
    }

    return { group, modelHolder, tele, teleMat };
  }

  function buildGatheringNodeVisual(itemId) {
    const holder = new THREE.Group();
    const grad = Toon.getToonGradient();

    // Soft golden highlight ring on ground
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.68, 20),
      new THREE.MeshBasicMaterial({ color: 0xffd53d, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    holder.add(ring);

    if (itemId === 'yakusou' && Assets) {
      Assets.mount('dng_herb', holder, { y: 0.02, scale: 1.25 });
    } else if (itemId === 'kinoko' && Assets) {
      Assets.mount('dng_mushroom', holder, { y: 0.02, scale: 1.35 });
    } else if (itemId === 'take') {
      // Sculpted bamboo cluster
      const bMat = new THREE.MeshToonMaterial({ color: 0x4ade80, gradientMap: grad });
      [[-0.18, 0], [0.16, 0.12], [0.02, -0.18]].forEach(([bx, bz], idx) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.7 + idx * 0.35, 8), bMat);
        stalk.position.set(bx, 0.85 + idx * 0.17, bz);
        holder.add(stalk);
      });
    } else {
      // Glowing sakura petal pile
      const pMat = new THREE.MeshToonMaterial({ color: 0xff8fab, gradientMap: grad, emissive: 0xff5c8a, emissiveIntensity: 0.25 });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), pMat);
        p.scale.set(1.2, 0.4, 1.0);
        p.position.set(Math.cos(a) * 0.24, 0.15 + (i % 2) * 0.12, Math.sin(a) * 0.24);
        holder.add(p);
      }
    }
    return holder;
  }

  function makeLabel(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  function clear(group) {
    active = false;
    while (group.children.length) group.remove(group.children[0]);
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
    labelLayer = null;
    nodes = [];
    mobs = [];
    lootOrbs = [];
    portals = [];
    colliders = [];
  }

  function enter(group, fxLayer) {
    clear(group);
    active = true;
    const grad = Toon.getToonGradient();
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');

    labelLayer = document.createElement('div');
    labelLayer.id = 'outskirts-label-layer';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(labelLayer);

    // 1. Meadow Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(70, 70),
      new THREE.MeshToonMaterial({ map: makeForestGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 2. Scenic Meiji Shrine Pond (East clearing)
    const pond = new THREE.Mesh(
      new THREE.CircleGeometry(6.2, 24),
      new THREE.MeshToonMaterial({ color: 0x38bdf8, gradientMap: grad, emissive: 0x0284c7, emissiveIntensity: 0.2 })
    );
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(15.5, 0.04, 4.0);
    group.add(pond);
    colliders.push({ x: 15.5, z: 4.0, r: 5.5 });

    // 3. Vermilion Torii Gates lining the North-South Shrine Path!
    if (Assets) {
      [-18, -6, 12].forEach((tz) => {
        Assets.mount('dng_torii', group, { x: 0, y: 0, z: tz, scale: 1.25 });
      });
      // Stone lanterns beside the path
      [[-4.2, -15], [4.2, -15], [-4.2, 8], [4.2, 8], [-4.2, 21], [4.2, 21]].forEach(([lx, lz]) => {
        Assets.mount('prop_stone_lantern', group, { x: lx, y: 0, z: lz, scale: 1.05 });
      });
    }

    // 4. Perimeter Sakura & Pine Forest Trees (forming natural bounds)
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x6f4e37, gradientMap: grad });
    const sakuraMat = new THREE.MeshToonMaterial({ color: 0xffb3c6, gradientMap: grad });
    const pineMat = new THREE.MeshToonMaterial({ color: 0x2d6a4f, gradientMap: grad });
    for (let i = 0; i < 36; i++) {
      const a = (Math.PI * 2 * i) / 36;
      const dist = 28.5 + (i % 3) * 2.1;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      if (Math.abs(tx) < 4.5 && (tz > 23 || tz < -23)) continue; // keep North/South gates open
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.8, 7), trunkMat);
      tr.position.y = 1.4;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(2.1 + (i % 3) * 0.35, 9, 7), i % 2 === 0 ? sakuraMat : pineMat);
      leaf.position.y = 3.5;
      tree.add(tr, leaf);
      group.add(tree);
    }

    // Scenic inner grove trees
    [[-14, -10], [-18, 8], [14, -14], [-12, 16], [18, 16]].forEach(([tx, tz], idx) => {
      const tree = new THREE.Group();
      tree.position.set(tx, 0, tz);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.36, 2.5, 7), trunkMat);
      tr.position.y = 1.25;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(2.0, 10, 8), idx % 2 === 0 ? sakuraMat : pineMat);
      leaf.position.y = 3.3;
      tree.add(tr, leaf);
      group.add(tree);
      colliders.push({ x: tx, z: tz, r: 1.2 });
    });

    // 5. Glowing Portal Pads: South Return to Shibuya, North Dungeon Entrance, Camp Herbalist!
    const makePad = (x, z, col) => {
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(2.1, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.06, z);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.9, 2.25, 28),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.08, z);
      group.add(pad, ring);
    };

    // North Dungeon Gate (z = -24)
    makePad(0, -24, 0x00f0ff);
    if (Assets) Assets.mount('dng_ladder', group, { x: 0, y: 0, z: -24.5, scale: 1.3 });
    portals.push({
      id: 'enter_dungeon', x: 0, z: -24, r: 3.1,
      jpLabel: '迷宮', subLabel: '지하 미궁 20층',
      labelEl: makeLabel('world-marker shop-door-badge', `<span class="nb-ico">${ico('sword')}</span><span class="nb-name">言霊ダンジョン (20층 미궁)</span><span class="nb-title">입장 / 엘리베이터</span>`)
    });

    // South Return Gate to Shibuya Town (z = +25)
    makePad(0, 25, 0xffd166);
    portals.push({
      id: 'return_shibuya', x: 0, z: 25, r: 3.1,
      jpLabel: '渋谷', subLabel: '시부야 마을 복귀',
      labelEl: makeLabel('world-marker shop-door-badge', `<span class="nb-ico">${ico('city')}</span><span class="nb-name">渋谷タウン (시작의 마을)</span><span class="nb-title">돌아가기</span>`)
    });

    // Yoyogi Campfire Rest & Potion Herbalist (x = -7.5, z = 14)
    makePad(-7.5, 14, 0x47ff9c);
    const campLog = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 0.4, 10), trunkMat);
    campLog.position.set(-7.5, 0.2, 14);
    const campFlame = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.9, 8), new THREE.MeshBasicMaterial({ color: 0xff9f43 }));
    campFlame.position.set(-7.5, 0.72, 14);
    group.add(campLog, campFlame);
    portals.push({
      id: 'outskirts_camp', x: -7.5, z: 14, r: 2.8,
      jpLabel: '休憩', subLabel: '모닥불 휴식 & 회복',
      labelEl: makeLabel('world-marker shop-door-badge', `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">요요기 모닥불 쉼터</span><span class="nb-title">HP/SP 회복</span>`)
    });

    // 6. 10 Gathering Nodes across the woods (yakusou, kinoko, sakura_ha, take)
    const nodeSpecs = [
      { itemId: 'yakusou', x: -10, z: 10 },
      { itemId: 'yakusou', x: 9, z: 13 },
      { itemId: 'yakusou', x: -15, z: -2 },
      { itemId: 'kinoko', x: -12, z: -12 },
      { itemId: 'kinoko', x: 11, z: -9 },
      { itemId: 'kinoko', x: -19, z: 12 },
      { itemId: 'sakura_ha', x: -8, z: -17 },
      { itemId: 'sakura_ha', x: 10, z: -18 },
      { itemId: 'take', x: 17, z: -5 },
      { itemId: 'take', x: 19, z: 12 }
    ];
    nodes = nodeSpecs.map((spec, idx) => {
      const it = RpgData.ITEMS[spec.itemId];
      const mesh = buildGatheringNodeVisual(spec.itemId);
      mesh.position.set(spec.x, 0, spec.z);
      group.add(mesh);
      const labelEl = makeLabel(
        'world-marker npc-bubble',
        `<span class="nb-name">${it.nameJa}</span><span class="nb-title">${it.reading} · ${it.nameKo}</span>`
      );
      return { id: 'node_' + idx, ...spec, item: it, mesh, labelEl, respawnTimer: 0 };
    });

    // 7. 6 Beginner Field Monsters patrolling clearings (Slime x2, Bat x2, Tanuki x2)
    const mobSpecs = [
      { mobId: 'slime', x: -11, z: 2 },
      { mobId: 'slime', x: 8, z: 2 },
      { mobId: 'bat', x: -14, z: -15 },
      { mobId: 'bat', x: 13, z: -13 },
      { mobId: 'tanuki', x: -17, z: 5 },
      { mobId: 'tanuki', x: 12, z: -2 }
    ];
    mobs = mobSpecs.map((ms, idx) => spawnFieldMob(group, ms.mobId, ms.x, ms.z, idx));

    return { spawnPos: { x: 0, z: 21 } };
  }

  function spawnFieldMob(group, mobId, hx, hz, idx) {
    const def = RpgData.MONSTERS[mobId];
    const vis = makeMobVisual(def);
    vis.group.position.set(hx, 0, hz);
    group.add(vis.group);
    const weakEl = window.KotobaData.elements.find((e) => e.id === def.weak) || window.KotobaData.elements[0];
    const labelEl = makeLabel(
      'world-marker npc-bubble anime',
      `<span class="nb-name">${def.nameJa}</span><span class="nb-title">弱:${weakEl.kanji} · HP ${def.hp}</span>`
    );
    return {
      id: 'fmob_' + idx,
      mobId,
      def,
      weakEl,
      homeX: hx,
      homeZ: hz,
      x: hx,
      z: hz,
      hp: def.hp,
      maxHp: def.hp,
      alive: true,
      respawnTimer: 0,
      atkCd: 1.5 + Math.random(),
      stunTimer: 0,
      hitFlash: 0,
      chargeTimer: 0,
      phase: Math.random() * Math.PI * 2,
      vis,
      labelEl
    };
  }

  function resolveCollision(nx, nz) {
    let x = Math.max(-26.5, Math.min(26.5, nx));
    let z = Math.max(-26.5, Math.min(26.5, nz));
    for (const c of colliders) {
      const dx = x - c.x;
      const dz = z - c.z;
      const d = Math.hypot(dx, dz);
      if (d < c.r && d > 0.001) {
        x = c.x + (dx / d) * c.r;
        z = c.z + (dz / d) * c.r;
      }
    }
    return { x, z };
  }

  function spawnLootOrb(group, x, z, yen, itemId) {
    const mat = new THREE.MeshBasicMaterial({ color: itemId ? 0x47ff9c : 0xffd53d });
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), mat);
    mesh.position.set(x, 0.35, z);
    group.add(mesh);
    lootOrbs.push({ mesh, x, z, yen: yen || 0, itemId: itemId || null, life: 22 });
  }

  function playerAttack(group, origin, forward, range, baseDmg, elemId, critChance, callbacks) {
    if (!active) return { hitCount: 0 };
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    let hitCount = 0;

    for (const m of mobs) {
      if (!m.alive) continue;
      const dx = m.x - origin.x;
      const dz = m.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + (m.def.radius || 0.7)) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (dist > 1.4 && dot < 0.12) continue;

      hitCount++;
      const isWeak = m.def.weak === elemId;
      const isCrit = Math.random() < (critChance || 0.1);
      const dmg = Math.round(baseDmg * (isWeak ? 1.85 : 1.0) * (isCrit ? 1.45 : 1.0));
      m.hp = Math.max(0, m.hp - dmg);
      m.hitFlash = 0.18;
      if (isWeak) m.stunTimer = Math.max(m.stunTimer, 0.9);

      // Knockback
      const kb = isWeak ? 1.2 : 0.65;
      const safe = resolveCollision(m.x + (dx / Math.max(0.1, dist)) * kb, m.z + (dz / Math.max(0.1, dist)) * kb);
      m.x = safe.x;
      m.z = safe.z;

      if (callbacks && callbacks.onHit) {
        callbacks.onHit(m.x, m.z, dmg, isWeak ? 'break' : isCrit ? 'crit' : 'normal', isWeak ? `弱点! ${dmg}` : String(dmg));
      }

      if (m.hp <= 0) {
        m.alive = false;
        m.respawnTimer = 18;
        m.vis.group.visible = false;
        m.labelEl.style.display = 'none';
        const yenDrop = Math.round(m.def.yen * stats.yenMult);
        const dropped = Math.random() < Math.min(0.95, m.def.dropChance * stats.dropMult) ? m.def.dropId : null;
        spawnLootOrb(group, m.x, m.z, yenDrop, dropped);
        if (Rpg) Rpg.recordKill(m.mobId);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop);
      } else {
        m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
      }
    }
    return { hitCount };
  }

  function gatherNode(node, callbacks) {
    if (!node || node.respawnTimer > 0) return false;
    node.respawnTimer = 25;
    node.mesh.visible = false;
    node.labelEl.style.display = 'none';
    if (window.KotobaRpg) window.KotobaRpg.recordGather(node.itemId, 1);
    if (window.KotobaSound) {
      window.KotobaSound.reward();
      window.KotobaSound.speakJP(node.item.reading || node.item.nameJa);
    }
    if (callbacks && callbacks.onGather) callbacks.onGather(node.item, node.x, node.z);
    return true;
  }

  function update(dt, time, player, petPos, projectToScreen, callbacks) {
    if (!active) return { nearest: null };
    const group = portals.length ? null : null;

    // 1. Update Gathering Nodes & Respawn
    let nearest = null;
    let bestD = 3.2;

    for (const p of portals) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      const sp = projectToScreen(new THREE.Vector3(p.x, 2.0, p.z));
      if (sp.visible && d < 32) {
        p.labelEl.style.display = 'flex';
        p.labelEl.style.left = sp.x + 'px';
        p.labelEl.style.top = sp.y + 'px';
      } else {
        p.labelEl.style.display = 'none';
      }
      if (d < p.r && d < bestD) {
        bestD = d;
        nearest = { kind: 'outskirts_portal', portal: p, jpLabel: p.jpLabel, subLabel: p.subLabel };
      }
    }

    for (const n of nodes) {
      if (n.respawnTimer > 0) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.respawnTimer = 0;
          n.mesh.visible = true;
        }
        continue;
      }
      n.mesh.rotation.y = Math.sin(time * 1.4 + n.x) * 0.15;
      const d = Math.hypot(player.x - n.x, player.z - n.z);
      const sp = projectToScreen(new THREE.Vector3(n.x, 1.35, n.z));
      if (sp.visible && d < 18) {
        n.labelEl.style.display = 'flex';
        n.labelEl.style.left = sp.x + 'px';
        n.labelEl.style.top = sp.y + 'px';
      } else {
        n.labelEl.style.display = 'none';
      }
      if (d < 2.6 && d < bestD) {
        bestD = d;
        nearest = { kind: 'gather_node', node: n, jpLabel: '採集', subLabel: `${n.item.nameJa} (${n.item.nameKo})` };
      }
    }

    // 2. Update Field Monsters (Hop / Swoop / Roll-Charge AI!)
    for (const m of mobs) {
      if (!m.alive) {
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.x = m.homeX;
          m.z = m.homeZ;
          m.vis.group.position.set(m.x, 0, m.z);
          m.vis.group.visible = true;
          m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
        }
        continue;
      }

      if (m.hitFlash > 0) m.hitFlash -= dt;
      if (m.stunTimer > 0) {
        m.stunTimer -= dt;
        m.vis.modelHolder.rotation.z = Math.sin(time * 32) * 0.18;
      } else {
        m.vis.modelHolder.rotation.z = 0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const d = Math.hypot(dx, dz);
        m.atkCd -= dt;

        if (d < 11.5 && d > 1.35) {
          const spd = m.def.speed * (m.chargeTimer > 0 ? 1.8 : 1.0);
          const safe = resolveCollision(m.x + (dx / d) * spd * dt, m.z + (dz / d) * spd * dt);
          m.x = safe.x;
          m.z = safe.z;
          m.vis.group.rotation.y = Math.atan2(dx, dz);
        } else if (d >= 11.5) {
          // Gentle patrol around home
          const tx = m.homeX + Math.cos(time * 0.7 + m.phase) * 2.4;
          const tz = m.homeZ + Math.sin(time * 0.6 + m.phase) * 2.4;
          m.x += (tx - m.x) * Math.min(1, dt * 1.4);
          m.z += (tz - m.z) * Math.min(1, dt * 1.4);
          m.vis.group.rotation.y = Math.atan2(tx - m.x, tz - m.z);
        }

        // Visual telegraph + melee hit
        if (d < 2.2 && m.atkCd <= 0.45 && m.atkCd > 0) {
          m.vis.teleMat.opacity = 0.55;
        } else {
          m.vis.teleMat.opacity = 0;
        }
        if (d < 1.85 && m.atkCd <= 0) {
          m.atkCd = 1.9;
          if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(m.def.atk, m.def.nameJa);
        }
      }

      // Cute bounce animation
      const hopY = m.def.behavior === 'swoop'
        ? 0.35 + Math.sin(time * 5 + m.phase) * 0.18
        : Math.abs(Math.sin(time * 5.2 + m.phase)) * 0.16;
      m.vis.group.position.set(m.x, 0, m.z);
      m.vis.modelHolder.position.y = hopY;

      const sp = projectToScreen(new THREE.Vector3(m.x, 1.8, m.z));
      const d = Math.hypot(player.x - m.x, player.z - m.z);
      if (sp.visible && d < 20) {
        m.labelEl.style.display = 'flex';
        m.labelEl.style.left = sp.x + 'px';
        m.labelEl.style.top = sp.y + 'px';
      } else {
        m.labelEl.style.display = 'none';
      }
    }

    // 3. Loot Orbs (auto-collected by player OR companion dog!)
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.life -= dt;
      o.mesh.rotation.y += dt * 3.5;
      o.mesh.position.y = 0.35 + Math.sin(time * 5 + i) * 0.1;

      const dp = Math.hypot(player.x - o.x, player.z - o.z);
      const dDog = petPos ? Math.hypot(petPos.x - o.x, petPos.z - o.z) : 99;
      if (dp < 4.5 || dDog < 4.5) {
        const tx = dDog < dp ? petPos.x : player.x;
        const tz = dDog < dp ? petPos.z : player.z;
        o.x += (tx - o.x) * Math.min(1, dt * 6.5);
        o.z += (tz - o.z) * Math.min(1, dt * 6.5);
        o.mesh.position.x = o.x;
        o.mesh.position.z = o.z;
      }

      if (dp < 1.15 || dDog < 1.15 || o.life <= 0) {
        if (o.life > 0 && callbacks && callbacks.onPickup) {
          callbacks.onPickup(o.yen, o.itemId);
        }
        if (o.mesh.parent) o.mesh.parent.remove(o.mesh);
        lootOrbs.splice(i, 1);
      }
    }

    return { nearest };
  }

  window.ShibuyaOutskirts = {
    enter,
    clear,
    update,
    resolveCollision,
    playerAttack,
    gatherNode,
    isActive: () => active
  };
})();
