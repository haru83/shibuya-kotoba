(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  const Assets = window.ShibuyaAssets;
  const RpgData = window.KotobaRpgData;

  let active = false;
  let currentFloor = 1;
  let labelLayer = null;
  let roomGroup = null;
  let mobs = [];
  let breakables = [];
  let projectiles = [];
  let lootOrbs = [];
  let ladder = null;
  let chest = null;
  let elevatorPad = null;
  let exitPad = null;
  let bossRef = null;
  let parryTimer = 11;
  let pomHealTimer = 0;

  function makeFloorTexture(biome) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#' + biome.floorColor.toString(16).padStart(6, '0');
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = '#' + biome.accentColor.toString(16).padStart(6, '0');
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 472, 472);
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function makeLabel(cls, html) {
    const el = document.createElement('div');
    el.className = cls;
    el.innerHTML = html;
    el.style.display = 'none';
    if (labelLayer) labelLayer.appendChild(el);
    return el;
  }

  function makeMobVisual(def) {
    const group = new THREE.Group();
    const grad = Toon.getToonGradient();

    const fb = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.48 * (def.scale || 1), 0),
      new THREE.MeshToonMaterial({ color: def.color || 0x475569, gradientMap: grad })
    );
    fb.position.y = 0.6 * (def.scale || 1);
    group.add(fb);

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(def.radius || 0.78, 16),
      new THREE.MeshBasicMaterial({ color: 0x05070e, transparent: true, opacity: 0.42, depthWrite: false })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.03;
    group.add(shadow);

    const teleMat = new THREE.MeshBasicMaterial({ color: 0xff2a7a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const teleRadius = def.isBoss ? 3.2 : (def.behavior === 'spore_aoe' || def.behavior === 'heavy_slam' ? 2.6 : 1.5);
    const tele = new THREE.Mesh(new THREE.RingGeometry(0.4, teleRadius, 28), teleMat);
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.06;
    group.add(tele);

    const modelHolder = new THREE.Group();
    modelHolder.scale.setScalar(def.scale || 1.0);
    group.add(modelHolder);

    if (Assets && def.model) {
      Assets.loadAsset(def.model).then((tpl) => {
        if (!tpl || !group.parent) return;
        fb.visible = false;
        modelHolder.add(tpl.clone(true));
      });
    }

    return { group, modelHolder, tele, teleMat, teleRadius };
  }

  function clear(group) {
    active = false;
    while (group.children.length) group.remove(group.children[0]);
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
    labelLayer = null;
    roomGroup = null;
    mobs = [];
    breakables = [];
    projectiles = [];
    lootOrbs = [];
    ladder = null;
    chest = null;
    elevatorPad = null;
    exitPad = null;
    bossRef = null;
  }

  function spawnLadderAt(x, z) {
    if (ladder || !roomGroup) return;
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    if (Assets) {
      Assets.mount('dng_ladder', holder, { y: 0, scale: 1.15 });
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.1), new THREE.MeshBasicMaterial({ color: 0x47ff9c }));
      m.position.y = 0.1;
      holder.add(m);
    }
    roomGroup.add(holder);
    const nextFloor = currentFloor + 1;
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge done',
      `<span class="nb-ico">${ico('chevron')}</span><span class="nb-name">${currentFloor >= 20 ? '미궁 제패 출구' : `${nextFloor}층 계단 발견!`}</span>`
    );
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_ladder', nextFloor });
      }
    });
    ladder = { x, z, holder, labelEl };
  }

  function spawnChestAt(x, z, special) {
    if (chest || !roomGroup) return;
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const holder = new THREE.Group();
    holder.position.set(x, 0, z);
    if (Assets) {
      Assets.mount('dng_chest', holder, { y: 0, scale: 1.15 });
    } else {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), new THREE.MeshBasicMaterial({ color: 0xffca28 }));
      m.position.y = 0.35;
      holder.add(m);
    }
    roomGroup.add(holder);
    const labelEl = makeLabel(
      'world-marker interactive-marker shop-door-badge',
      `<span class="nb-ico">${ico('gift')}</span><span class="nb-name">${special ? '보스 보물상자' : '잠긴 보물상자'}</span><span class="nb-title">퀴즈 해금</span>`
    );
    labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (chest && !chest.opened && window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_chest', special: chest.special });
      }
    });
    chest = { x, z, holder, labelEl, opened: false, special: !!special };
  }

  function enterFloor(group, fxLayer, floorNum) {
    clear(group);
    active = true;
    roomGroup = group;
    currentFloor = Math.max(1, Math.min(20, Number(floorNum) || 1));
    parryTimer = 11;
    pomHealTimer = 0;

    if (window.KotobaRpg) window.KotobaRpg.recordFloorReached(currentFloor);

    const biome = RpgData.getBiomeForFloor(currentFloor);
    const grad = Toon.getToonGradient();
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    const isBossFloor = currentFloor === 10 || currentFloor === 20;
    const isElevatorFloor = currentFloor % 5 === 0;

    labelLayer = document.createElement('div');
    labelLayer.id = 'dungeon-label-layer';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(labelLayer);

    // 1. Compact Stardew-style 26m x 26m Stone Room + Themed Perimeter Walls
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(26, 26),
      new THREE.MeshToonMaterial({ map: makeFloorTexture(biome), gradientMap: grad })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    group.add(floorMesh);

    const wallMat = new THREE.MeshToonMaterial({ color: biome.wallColor, gradientMap: grad });
    const accentMat = new THREE.MeshBasicMaterial({ color: biome.accentColor });
    [
      [0, 2.2, -13.2, 27.2, 4.4, 0.8],
      [0, 0.55, 13.2, 27.2, 1.1, 0.8],
      [-13.2, 2.2, 0, 0.8, 4.4, 27.2],
      [13.2, 2.2, 0, 0.8, 4.4, 27.2]
    ].forEach(([wx, wy, wz, w, h, d]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
      wall.position.set(wx, wy, wz);
      group.add(wall);
    });

    // Corner glowing pillars + theme props
    [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]].forEach(([px, pz]) => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 4.6, 8), wallMat);
      pil.position.set(px, 2.3, pz);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.08, 6, 16), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(px, 3.3, pz);
      group.add(pil, ring);
    });
    if (biome.id === 'shrine' && Assets) {
      Assets.mount('dng_torii', group, { x: 0, y: 0, z: -11.2, scale: 1.0 });
    }

    // 2. South Escape Pad (return to Outskirts / Shibuya anytime!)
    const exitRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 22),
      new THREE.MeshBasicMaterial({ color: 0xffd166, side: THREE.DoubleSide })
    );
    exitRing.rotation.x = -Math.PI / 2;
    exitRing.position.set(0, 0.06, 10.6);
    group.add(exitRing);
    exitPad = {
      x: 0, z: 10.6,
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('door')}</span><span class="nb-name">지상 귀환 출구</span>`)
    };
    exitPad.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'dungeon_exit' });
      }
    });

    // 3. Elevator Console on every 5th floor (5F, 10F, 15F, 20F)
    if (isElevatorFloor) {
      const unlocked = window.KotobaRpg && window.KotobaRpg.state.unlockedElevators.includes(currentFloor);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(1.1, 1.25, 0.22, 16),
        new THREE.MeshBasicMaterial({ color: unlocked ? 0x47ff9c : 0x00f0ff })
      );
      pad.position.set(-8.5, 0.11, 8.5);
      group.add(pad);
      elevatorPad = {
        x: -8.5, z: 8.5, floor: currentFloor, unlocked,
        labelEl: makeLabel(
          'world-marker interactive-marker shop-door-badge' + (unlocked ? ' done' : ''),
          `<span class="nb-ico">${ico('bolt')}</span><span class="nb-name">${currentFloor}층 엘리베이터</span><span class="nb-title">${unlocked ? '해금 완료' : '봉인 해제 (3문제)'}</span>`
        )
      };
      elevatorPad.labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (elevatorPad && window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'dungeon_elevator', floor: elevatorPad.floor, unlocked: elevatorPad.unlocked });
        }
      });
    }

    // 4. Spawn Breakable Glitch Ores & Shrine Pots (Stardew Mines loop!)
    const breakCount = isBossFloor ? 4 : 8 + (currentFloor % 3);
    const ladderHolderIdx = Math.floor(Math.random() * breakCount);
    for (let i = 0; i < breakCount; i++) {
      let rx = 0, rz = 0;
      for (let tries = 0; tries < 15; tries++) {
        rx = (Math.random() - 0.5) * 20;
        rz = -9 + Math.random() * 16;
        if (Math.hypot(rx, rz - 9) > 4.2 && Math.hypot(rx, rz) > 2.2) break;
      }
      const isPot = i % 3 === 0;
      const holder = new THREE.Group();
      holder.position.set(rx, 0, rz);
      if (Assets) {
        Assets.mount(isPot ? 'dng_pot' : 'dng_ore', holder, { y: 0, scale: isPot ? 1.15 : 1.05 });
      } else {
        const rock = new THREE.Mesh(
          new THREE.DodecahedronGeometry(0.55, 0),
          new THREE.MeshToonMaterial({ color: isPot ? 0xc2410c : biome.oreColor, gradientMap: grad })
        );
        rock.position.y = 0.45;
        holder.add(rock);
      }
      group.add(holder);
      breakables.push({
        id: 'brk_' + i,
        isPot,
        x: rx,
        z: rz,
        hp: isPot ? 22 : 34 + currentFloor * 2,
        alive: true,
        hasLadder: !isBossFloor && i === ladderHolderIdx,
        holder
      });
    }

    // 5. Locked Japanese Quiz Treasure Chest on odd floors >= 3 or 5F/15F!
    if (!isBossFloor && (currentFloor === 5 || currentFloor === 15 || currentFloor % 2 === 1)) {
      spawnChestAt(8.2, -8.2, currentFloor === 5 || currentFloor === 15);
    }

    // 6. Spawn Floor Monsters (or 10F/20F Boss!)
    if (isBossFloor) {
      const bId = currentFloor === 10 ? 'tengu' : 'overlord';
      const bDef = RpgData.MONSTERS[bId];
      const vis = makeMobVisual(bDef);
      vis.group.position.set(0, 0, -5.5);
      group.add(vis.group);
      const weakEl = window.KotobaData.elements.find((e) => e.id === bDef.weak) || window.KotobaData.elements[0];
      const labelEl = makeLabel(
        'world-marker npc-bubble anime',
        `<span class="nb-name">${bDef.nameJa}</span><span class="nb-title">BOSS · 弱:${weakEl.kanji}</span>`
      );
      bossRef = {
        id: 'boss_' + currentFloor,
        mobId: bId,
        def: bDef,
        weakEl,
        x: 0, z: -5.5,
        hp: bDef.hp,
        maxHp: bDef.hp,
        stagger: 0,
        staggeredTimer: 0,
        alive: true,
        atkCd: 2.2,
        specialCd: 4.5,
        stunTimer: 0,
        phase: 0,
        vis,
        labelEl
      };
      mobs.push(bossRef);
    } else {
      const mobCount = Math.min(7, 3 + Math.floor(currentFloor / 4));
      for (let i = 0; i < mobCount; i++) {
        const mobId = biome.mobs[i % biome.mobs.length];
        const def = RpgData.MONSTERS[mobId];
        const scaleMult = 1 + (currentFloor - 1) * 0.055;
        const maxHp = Math.round(def.hp * scaleMult);
        const mx = (Math.random() - 0.5) * 18;
        const mz = -9 + Math.random() * 12;
        const vis = makeMobVisual(def);
        vis.group.position.set(mx, 0, mz);
        group.add(vis.group);
        const weakEl = window.KotobaData.elements.find((e) => e.id === def.weak) || window.KotobaData.elements[0];
        const labelEl = makeLabel(
          'world-marker npc-bubble anime',
          `<span class="nb-name">${def.nameJa}</span><span class="nb-title">弱:${weakEl.kanji} · HP ${maxHp}</span>`
        );
        mobs.push({
          id: 'dmob_' + i,
          mobId,
          def,
          weakEl,
          x: mx, z: mz,
          hp: maxHp,
          maxHp,
          alive: true,
          atkCd: 1.4 + Math.random() * 1.2,
          specialCd: 3.0 + Math.random() * 2.0,
          teleTimer: 0,
          stunTimer: 0,
          phase: Math.random() * Math.PI * 2,
          vis,
          labelEl
        });
      }
    }

    return {
      floor: currentFloor,
      biome,
      isBossFloor,
      spawnPos: { x: 0, z: 9.2 }
    };
  }

  function resolveCollision(nx, nz) {
    return {
      x: Math.max(-11.8, Math.min(11.8, nx)),
      z: Math.max(-11.8, Math.min(11.8, nz))
    };
  }

  function makeOrbVisual(isItem) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(isItem ? 0.30 : 0.22, 0),
      new THREE.MeshBasicMaterial({ color: isItem ? 0x47ff9c : 0xffd53d })
    );
    g.add(core);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(isItem ? 0.34 : 0.24, isItem ? 0.48 : 0.34, 16),
      new THREE.MeshBasicMaterial({
        color: isItem ? 0x7df9ff : 0xfff3b0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide
      })
    );
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = -0.22;
    g.add(halo);
    return { group: g, core, halo };
  }

  function spawnLootOrb(x, z, yen, itemId) {
    if (!roomGroup) return;
    const orbsToMake = [];
    if (yen > 0) {
      const coinCount = yen >= 500 ? 2 : 1;
      const perCoin = Math.round(yen / coinCount);
      for (let c = 0; c < coinCount; c++) orbsToMake.push({ yen: perCoin, itemId: null });
    }
    if (itemId) orbsToMake.push({ yen: 0, itemId });

    orbsToMake.forEach((spec, idx) => {
      const vis = makeOrbVisual(!!spec.itemId);
      const ang = Math.random() * Math.PI * 2 + idx * 2.1;
      const popSpd = 2.2 + Math.random() * 1.6;
      vis.group.position.set(x, 0.55, z);
      roomGroup.add(vis.group);
      lootOrbs.push({
        mesh: vis.group,
        core: vis.core,
        halo: vis.halo,
        x,
        y: 0.55,
        z,
        vx: Math.cos(ang) * popSpd,
        vy: 4.6 + Math.random() * 1.4,
        vz: Math.sin(ang) * popSpd,
        age: 0,
        pulling: false,
        pullSpeed: 0,
        yen: spec.yen || 0,
        itemId: spec.itemId || null,
        life: 32
      });
    });
  }

  function spawnProjectile(x, z, vx, vz, dmg, color) {
    if (!roomGroup) return;
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshBasicMaterial({ color: color || 0xff2a7a })
    );
    mesh.position.set(x, 0.9, z);
    roomGroup.add(mesh);
    projectiles.push({ mesh, x, z, vx, vz, dmg, life: 4.5 });
  }

  function playerAttack(origin, forward, range, baseDmg, elemId, critChance, callbacks) {
    if (!active) return { hitCount: 0 };
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    let hitCount = 0;

    // 1. Hit Breakable Ores & Pots (Stardew Mining!)
    for (const b of breakables) {
      if (!b.alive) continue;
      const dx = b.x - origin.x;
      const dz = b.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + 0.75) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (dist > 1.3 && dot < 0.05) continue;

      hitCount++;
      b.hp -= baseDmg;
      if (callbacks && callbacks.onHit) callbacks.onHit(b.x, b.z, baseDmg, 'normal', b.isPot ? '割!' : '鉱!');
      if (b.hp <= 0) {
        b.alive = false;
        b.holder.visible = false;
        const yenDrop = Math.round((180 + currentFloor * 45) * stats.yenMult);
        let itemDrop = null;
        if (b.isPot) {
          if (Math.random() < 0.42) itemDrop = 'onigiri';
        } else {
          if (Math.random() < Math.min(0.85, 0.45 * stats.dropMult)) itemDrop = 'kotodama_stone';
        }
        spawnLootOrb(b.x, b.z, yenDrop, itemDrop);

        // Reveal hidden ladder!
        const remBreak = breakables.filter((x) => x.alive).length;
        if (b.hasLadder || (!ladder && remBreak === 0 && !bossRef)) {
          spawnLadderAt(b.x, b.z);
          if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
        }
      }
    }

    // 2. Hit Monsters & Bosses
    for (const m of mobs) {
      if (!m.alive) continue;
      const dx = m.x - origin.x;
      const dz = m.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + (m.def.radius || 0.8)) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (dist > 1.5 && dot < 0.05) continue;

      hitCount++;
      const isWeak = m.def.weak === elemId;
      const isCrit = Math.random() < (critChance || 0.1);
      // Kanji Golem front shield check (reduced frontal damage unless weak or flanking from behind!)
      let shieldMult = 1.0;
      if (m.def.behavior === 'shield_slam' && !isWeak) {
        const mobFwdX = Math.sin(m.vis.group.rotation.y);
        const mobFwdZ = Math.cos(m.vis.group.rotation.y);
        const facingPlayer = (mobFwdX * (-dx) + mobFwdZ * (-dz)) / Math.max(0.001, dist);
        if (facingPlayer > 0.35) shieldMult = 0.5;
      }
      const staggerMult = m.staggeredTimer > 0 ? 1.65 : 1.0;
      const dmg = Math.max(4, Math.round(baseDmg * (isWeak ? 1.85 : 1.0) * (isCrit ? 1.45 : 1.0) * shieldMult * staggerMult));
      m.hp = Math.max(0, m.hp - dmg);
      if (isWeak) m.stunTimer = Math.max(m.stunTimer, m.def.isBoss ? 0.5 : 0.95);
      if (m.def.isBoss) {
        m.stagger = Math.min(100, m.stagger + (isWeak ? 22 : 9));
        if (m.stagger >= 100) {
          m.stagger = 0;
          m.staggeredTimer = 5.0;
        }
      } else {
        const kb = isWeak ? 1.2 : 0.65;
        const safe = resolveCollision(m.x + (dx / Math.max(0.1, dist)) * kb, m.z + (dz / Math.max(0.1, dist)) * kb);
        m.x = safe.x;
        m.z = safe.z;
      }

      if (callbacks && callbacks.onHit) {
        const txt = shieldMult < 1 ? `堅 ${dmg}` : isWeak ? `弱点! ${dmg}` : String(dmg);
        callbacks.onHit(m.x, m.z, dmg, isWeak ? 'break' : isCrit ? 'crit' : 'normal', txt);
      }

      if (m.hp <= 0) {
        m.alive = false;
        m.vis.group.visible = false;
        m.labelEl.style.display = 'none';
        const yenDrop = Math.round(m.def.yen * stats.yenMult);
        const dropped = Math.random() < Math.min(1.0, m.def.dropChance * stats.dropMult) ? m.def.dropId : null;
        spawnLootOrb(m.x, m.z, yenDrop, dropped);
        if (Rpg) Rpg.recordKill(m.mobId);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop);

        if (m.def.isBoss) {
          spawnChestAt(0, -6.5, true);
          spawnLadderAt(0, -2.5);
          if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(m.def, currentFloor);
        } else {
          // If all monsters cleared and ladder not yet revealed, reveal ladder!
          const remMobs = mobs.filter((x) => x.alive).length;
          if (!ladder && remMobs === 0) {
            spawnLadderAt(m.x, m.z);
            if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
          }
        }
      } else {
        m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
      }
    }

    return { hitCount };
  }

  function applyOugiAoe(mult, callbacks) {
    if (!active) return;
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { atk: 24, dropMult: 1, yenMult: 1 };
    const dmg = Math.round(stats.atk * 3.8 * (mult || 1.2));
    for (const m of mobs) {
      if (!m.alive) continue;
      m.hp = Math.max(0, m.hp - dmg);
      m.stunTimer = 1.6;
      if (callbacks && callbacks.onHit) callbacks.onHit(m.x, m.z, dmg, 'break', `奥義 ${dmg}!`);
      if (m.hp <= 0) {
        m.alive = false;
        m.vis.group.visible = false;
        m.labelEl.style.display = 'none';
        const yenDrop = Math.round(m.def.yen * stats.yenMult);
        spawnLootOrb(m.x, m.z, yenDrop, m.def.dropId);
        if (Rpg) Rpg.recordKill(m.mobId);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop);
        if (m.def.isBoss) {
          spawnChestAt(0, -6.5, true);
          spawnLadderAt(0, -2.5);
          if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(m.def, currentFloor);
        }
      }
    }
    if (!ladder && !bossRef && mobs.every((x) => !x.alive)) {
      spawnLadderAt(0, 0);
      if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
    }
  }

  function applyBossParryResult(ok, callbacks) {
    if (!bossRef || !bossRef.alive) return;
    if (ok) {
      bossRef.staggeredTimer = 6.0;
      bossRef.stagger = 0;
      const dmg = Math.round(bossRef.maxHp * 0.16);
      bossRef.hp = Math.max(1, bossRef.hp - dmg);
      if (callbacks && callbacks.onHit) callbacks.onHit(bossRef.x, bossRef.z, dmg, 'break', `PARRY ${dmg}!`);
    }
  }

  function markChestOpened() {
    if (!chest) return;
    chest.opened = true;
    chest.holder.visible = false;
    chest.labelEl.style.display = 'none';
  }

  function markElevatorUnlocked() {
    if (!elevatorPad) return;
    elevatorPad.unlocked = true;
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');
    elevatorPad.labelEl.classList.add('done');
    elevatorPad.labelEl.innerHTML = `<span class="nb-ico">${ico('bolt')}</span><span class="nb-name">${elevatorPad.floor}층 엘리베이터</span><span class="nb-title">해금 완료</span>`;
  }

  function update(dt, time, player, petPos, projectToScreen, callbacks) {
    if (!active) return { nearest: null, boss: null };
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { radar: false, healPer15s: 0 };

    // Pomeranian periodic heal passive!
    if (stats.healPer15s > 0) {
      pomHealTimer += dt;
      if (pomHealTimer >= 15) {
        pomHealTimer = 0;
        if (callbacks && callbacks.onDogHeal) callbacks.onDogHeal(stats.healPer15s);
      }
    }

    let nearest = null;
    let bestD = 3.8;

    // 1. Exit pad, Elevator, Chest, Ladder prompts
    if (exitPad) {
      const d = Math.hypot(player.x - exitPad.x, player.z - exitPad.z);
      const sp = projectToScreen(new THREE.Vector3(exitPad.x, 1.5, exitPad.z));
      exitPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { exitPad.labelEl.style.left = sp.x + 'px'; exitPad.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.2 && d < bestD) { bestD = d; nearest = { kind: 'dungeon_exit', jpLabel: '帰還', subLabel: '지상으로 귀환' }; }
    }

    if (elevatorPad) {
      const d = Math.hypot(player.x - elevatorPad.x, player.z - elevatorPad.z);
      const sp = projectToScreen(new THREE.Vector3(elevatorPad.x, 1.7, elevatorPad.z));
      elevatorPad.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { elevatorPad.labelEl.style.left = sp.x + 'px'; elevatorPad.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = {
          kind: 'dungeon_elevator',
          floor: elevatorPad.floor,
          unlocked: elevatorPad.unlocked,
          jpLabel: elevatorPad.unlocked ? '昇降' : '封印',
          subLabel: elevatorPad.unlocked ? '엘리베이터 이동' : `${elevatorPad.floor}층 봉인 해제`
        };
      }
    }

    if (chest && !chest.opened) {
      const d = Math.hypot(player.x - chest.x, player.z - chest.z);
      const sp = projectToScreen(new THREE.Vector3(chest.x, 1.4, chest.z));
      chest.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { chest.labelEl.style.left = sp.x + 'px'; chest.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = { kind: 'dungeon_chest', special: chest.special, jpLabel: '開錠', subLabel: '보물상자 퀴즈' };
      }
    }

    if (ladder) {
      const d = Math.hypot(player.x - ladder.x, player.z - ladder.z);
      const sp = projectToScreen(new THREE.Vector3(ladder.x, 1.5, ladder.z));
      ladder.labelEl.style.display = sp.visible ? 'flex' : 'none';
      if (sp.visible) { ladder.labelEl.style.left = sp.x + 'px'; ladder.labelEl.style.top = sp.y + 'px'; }
      if (d < 3.4 && d < bestD) {
        bestD = d;
        nearest = {
          kind: 'dungeon_ladder',
          nextFloor: currentFloor + 1,
          jpLabel: currentFloor >= 20 ? '凱旋' : '降下',
          subLabel: currentFloor >= 20 ? '20층 제패 귀환' : `${currentFloor + 1}층으로 내려가기`
        };
      }
    }

    // 2. Monster & Boss AI Updates (8 distinct patterns!)
    for (const m of mobs) {
      if (!m.alive) continue;
      if (m.staggeredTimer > 0) m.staggeredTimer -= dt;
      if (m.stunTimer > 0) {
        m.stunTimer -= dt;
        m.vis.modelHolder.rotation.z = Math.sin(time * 32) * 0.2;
        m.vis.teleMat.opacity = 0;
      } else if (m.staggeredTimer > 0) {
        m.vis.modelHolder.rotation.z = Math.sin(time * 16) * 0.12;
        m.vis.teleMat.opacity = 0;
      } else {
        m.vis.modelHolder.rotation.z = 0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const d = Math.hypot(dx, dz);
        m.atkCd -= dt;
        m.specialCd -= dt;
        m.vis.group.rotation.y = Math.atan2(dx, dz);

        const beh = m.def.behavior;
        const preferredDist = (beh === 'ranged' || beh === 'blink_shot') ? 6.5 : 1.5;

        if (d > preferredDist) {
          const spd = m.def.speed * (beh === 'roll_charge' && m.teleTimer > 0 ? 2.1 : 1.0);
          const safe = resolveCollision(m.x + (dx / Math.max(0.1, d)) * spd * dt, m.z + (dz / Math.max(0.1, d)) * spd * dt);
          m.x = safe.x;
          m.z = safe.z;
        } else if (beh === 'ranged' && d < 4.2) {
          // Ghost floats slightly back to maintain ranged spacing
          const safe = resolveCollision(m.x - (dx / Math.max(0.1, d)) * 1.5 * dt, m.z - (dz / Math.max(0.1, d)) * 1.5 * dt);
          m.x = safe.x;
          m.z = safe.z;
        }

        // Special pattern triggers
        if (beh === 'ranged' && m.atkCd <= 0 && d < 14) {
          m.atkCd = 2.4;
          spawnProjectile(m.x, m.z, (dx / d) * 7.2, (dz / d) * 7.2, m.def.atk, 0x38bdf8);
        } else if (beh === 'blink_shot' && m.specialCd <= 0) {
          m.specialCd = 4.2;
          const ang = Math.atan2(dz, dx) + (Math.random() > 0.5 ? 1.1 : -1.1);
          const safe = resolveCollision(player.x + Math.cos(ang) * 6.0, player.z + Math.sin(ang) * 6.0);
          m.x = safe.x; m.z = safe.z;
          const ndx = player.x - m.x, ndz = player.z - m.z, nd = Math.max(0.1, Math.hypot(ndx, ndz));
          [-0.22, 0, 0.22].forEach((spread) => {
            const ba = Math.atan2(ndz, ndx) + spread;
            spawnProjectile(m.x, m.z, Math.cos(ba) * 7.5, Math.sin(ba) * 7.5, m.def.atk * 0.85, 0xff6b00);
          });
        } else if ((beh === 'spore_aoe' || beh === 'heavy_slam' || m.def.isBoss) && m.specialCd <= 0 && d < 4.5) {
          if (m.teleTimer <= 0) {
            m.teleTimer = 0.85; // 0.85s red warning telegraph!
          }
        }

        if (m.teleTimer > 0) {
          m.teleTimer -= dt;
          m.vis.teleMat.opacity = 0.65;
          if (m.teleTimer <= 0) {
            m.vis.teleMat.opacity = 0;
            m.specialCd = m.def.isBoss ? 3.8 : 4.2;
            if (d < m.vis.teleRadius + 0.45 && callbacks && callbacks.onPlayerDamage) {
              callbacks.onPlayerDamage(Math.round(m.def.atk * 1.25), m.def.nameJa);
            }
          }
        } else {
          // Standard melee / boss projectile burst
          if (m.def.isBoss && m.atkCd <= 0) {
            m.atkCd = 2.3;
            const shots = currentFloor >= 20 ? 5 : 3;
            const baseA = Math.atan2(dz, dx);
            for (let s = 0; s < shots; s++) {
              const a = baseA + (s - (shots - 1) / 2) * 0.24;
              spawnProjectile(m.x, m.z, Math.cos(a) * 8.2, Math.sin(a) * 8.2, m.def.atk * 0.8, currentFloor >= 20 ? 0xff2a7a : 0xffca28);
            }
          } else if (d < (m.def.radius || 0.8) + 1.15 && m.atkCd <= 0) {
            m.atkCd = 1.7;
            if (callbacks && callbacks.onPlayerDamage) callbacks.onPlayerDamage(m.def.atk, m.def.nameJa);
          }
          m.vis.teleMat.opacity = (d < 2.2 && m.atkCd > 0 && m.atkCd < 0.4) ? 0.5 : 0;
        }

        // Boss conversation parry trigger!
        if (m.def.isBoss) {
          parryTimer -= dt;
          if (parryTimer <= 0 && callbacks && callbacks.onTriggerBossParry) {
            parryTimer = 15;
            callbacks.onTriggerBossParry(m.def);
          }
        }
      }

      const hover = (m.def.behavior === 'swoop' || m.def.behavior === 'ranged' || m.def.behavior === 'blink_shot' || m.def.isBoss)
        ? 0.28 + Math.sin(time * 4.5 + m.phase) * 0.16
        : Math.abs(Math.sin(time * 5.0 + m.phase)) * 0.14;
      m.vis.group.position.set(m.x, 0, m.z);
      m.vis.modelHolder.position.y = hover;

      const sp = projectToScreen(new THREE.Vector3(m.x, m.def.isBoss ? 2.8 : 1.9, m.z));
      if (sp.visible) {
        m.labelEl.style.display = 'flex';
        m.labelEl.style.left = sp.x + 'px';
        m.labelEl.style.top = sp.y + 'px';
      } else {
        m.labelEl.style.display = 'none';
      }
    }

    // 3. Projectiles
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      p.mesh.position.set(p.x, 0.9, p.z);
      const hitPlayer = Math.hypot(player.x - p.x, player.z - p.z) < 0.95;
      if (hitPlayer && callbacks && callbacks.onPlayerDamage) {
        callbacks.onPlayerDamage(Math.round(p.dmg), '언령탄');
      }
      if (hitPlayer || p.life <= 0 || Math.abs(p.x) > 12.5 || Math.abs(p.z) > 12.5) {
        if (p.mesh.parent) p.mesh.parent.remove(p.mesh);
        projectiles.splice(i, 1);
      }
    }

    // 4. Magnetic Loot Orbs (bounce pop-out + wide 9.5m accelerating magnet pull into player or dog!)
    const MAGNET_RADIUS = 9.5;
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.life -= dt;
      o.age += dt;
      o.core.rotation.y += dt * (o.pulling ? 9.2 : 3.8);

      if (!o.pulling && (o.y > 0.36 || o.vy > 0)) {
        o.vy -= 14.5 * dt;
        o.x = Math.max(-11.4, Math.min(11.4, o.x + o.vx * dt));
        o.z = Math.max(-11.4, Math.min(11.4, o.z + o.vz * dt));
        o.y += o.vy * dt;
        o.vx *= 0.92;
        o.vz *= 0.92;
        if (o.y <= 0.36) {
          o.y = 0.36;
          o.vy = Math.abs(o.vy) > 1.5 ? Math.abs(o.vy) * 0.32 : 0;
        }
      }

      const dp = Math.hypot(player.x - o.x, player.z - o.z);
      const dDog = petPos ? Math.hypot(petPos.x - o.x, petPos.z - o.z) : 99;
      const minD = Math.min(dp, dDog);

      if (o.age > 0.24 && minD < MAGNET_RADIUS) {
        o.pulling = true;
      }

      if (o.pulling) {
        const toDog = dDog < dp && petPos;
        const tx = toDog ? petPos.x : player.x;
        const tz = toDog ? petPos.z : player.z;
        const dx = tx - o.x;
        const dz = tz - o.z;
        const dist = Math.hypot(dx, dz);
        o.pullSpeed = Math.min(30, (o.pullSpeed || 9.0) + dt * 44);
        const step = Math.min(dist, o.pullSpeed * dt);
        if (dist > 0.001) {
          o.x += (dx / dist) * step;
          o.z += (dz / dist) * step;
        }
        o.y += (0.85 - o.y) * Math.min(1, dt * 8);
        const sc = Math.max(0.45, Math.min(1.15, dist / 2.2));
        o.mesh.scale.setScalar(sc);
        if (o.halo) o.halo.visible = false;
      }
      o.mesh.position.set(o.x, o.pulling ? o.y : (o.y + Math.sin(time * 5 + i) * 0.09), o.z);

      if (dp < 1.15 || dDog < 1.15 || o.life <= 0) {
        if (o.life > 0 && callbacks && callbacks.onPickup) callbacks.onPickup(o.yen, o.itemId, o.x, o.z);
        if (o.mesh.parent) o.mesh.parent.remove(o.mesh);
        lootOrbs.splice(i, 1);
      }
    }

    // Beagle radar hint: highlight the ore holding the hidden ladder!
    if (stats.radar && !ladder) {
      const hidden = breakables.find((b) => b.alive && b.hasLadder);
      if (hidden) hidden.holder.rotation.y = time * 2.4;
    }

    return {
      nearest,
      boss: bossRef && bossRef.alive ? bossRef : null,
      floor: currentFloor
    };
  }

  function findNearestMob(x, z, maxRange) {
    if (!active) return null;
    let best = null;
    let bestD = maxRange || 18;
    for (const m of mobs) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function applyPetDamage(targetMob, dmg, stunSec, callbacks) {
    if (!active || !targetMob || !targetMob.alive) return false;
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    const finalDmg = Math.max(5, Math.round(dmg || 16));
    targetMob.hp = Math.max(0, targetMob.hp - finalDmg);
    if (stunSec > 0) targetMob.stunTimer = Math.max(targetMob.stunTimer, targetMob.def.isBoss ? stunSec * 0.45 : stunSec);
    if (targetMob.def.isBoss) {
      targetMob.stagger = Math.min(100, targetMob.stagger + 10);
      if (targetMob.stagger >= 100) {
        targetMob.stagger = 0;
        targetMob.staggeredTimer = 5.0;
      }
    }
    if (callbacks && callbacks.onHit) {
      callbacks.onHit(targetMob.x, targetMob.z, finalDmg, 'crit', `🐾 ${finalDmg}`);
    }
    if (targetMob.hp <= 0) {
      targetMob.alive = false;
      targetMob.vis.group.visible = false;
      targetMob.labelEl.style.display = 'none';
      const yenDrop = Math.round(targetMob.def.yen * stats.yenMult);
      const dropped = Math.random() < Math.min(1.0, targetMob.def.dropChance * stats.dropMult) ? targetMob.def.dropId : null;
      spawnLootOrb(targetMob.x, targetMob.z, yenDrop, dropped);
      if (Rpg) Rpg.recordKill(targetMob.mobId);
      if (callbacks && callbacks.onKill) callbacks.onKill(targetMob.def, yenDrop);
      if (targetMob.def.isBoss) {
        spawnChestAt(0, -6.5, true);
        spawnLadderAt(0, -2.5);
        if (callbacks && callbacks.onBossDefeated) callbacks.onBossDefeated(targetMob.def, currentFloor);
      } else {
        const remMobs = mobs.filter((x) => x.alive).length;
        if (!ladder && remMobs === 0) {
          spawnLadderAt(targetMob.x, targetMob.z);
          if (callbacks && callbacks.onLadderFound) callbacks.onLadderFound(currentFloor + 1);
        }
      }
    } else {
      targetMob.labelEl.innerHTML = `<span class="nb-name">${targetMob.def.nameJa}</span><span class="nb-title">弱:${targetMob.weakEl.kanji} · HP ${targetMob.hp}</span>`;
    }
    return true;
  }

  window.ShibuyaDungeon = {
    enterFloor,
    clear,
    update,
    resolveCollision,
    playerAttack,
    findNearestMob,
    applyPetDamage,
    applyOugiAoe,
    applyBossParryResult,
    markChestOpened,
    markElevatorUnlocked,
    getFloor: () => currentFloor,
    isActive: () => active
  };
})();
