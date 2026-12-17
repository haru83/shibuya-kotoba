(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;

  let npcs = [];
  let npcGroup = null;
  let labelLayer = null;
  let waypoint = null;
  let gpsArrow = null;
  let gpsBeacon = null;

  // Shared geometries for fast 60fps rendering of all 55 3D NPCs
  const GEO = {
    legs: new THREE.CylinderGeometry(0.18, 0.2, 0.72, 8),
    torso: new THREE.CylinderGeometry(0.28, 0.34, 0.84, 9),
    head: new THREE.SphereGeometry(0.28, 12, 10),
    hair: new THREE.SphereGeometry(0.305, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
    cap: new THREE.CylinderGeometry(0.24, 0.29, 0.14, 10),
    chefHat: new THREE.CylinderGeometry(0.26, 0.22, 0.34, 10),
    glasses: new THREE.BoxGeometry(0.38, 0.11, 0.08),
    ring: new THREE.RingGeometry(0.68, 0.88, 20),
    gem: new THREE.OctahedronGeometry(0.22, 0)
  };

  const SHARED_SKIN = Toon.toonMat(0xffdfc4);
  const SHARED_PANTS = Toon.toonMat(0x1e293b);
  const SHARED_WHITE = Toon.toonMat(0xf8fafc);
  const SHARED_DARK = Toon.toonMat(0x111827);

  function isNpcCompleted(npc, study) {
    if (!study || !study.profile || !study.profile.completed) return false;
    if (npc.type === 'keigo') return (study.profile.completed.keigo || []).includes(npc.refId);
    if (npc.type === 'anime') return (study.profile.completed.quotes || []).includes(npc.refId);
    return false;
  }

  function buildNpcMesh(cfg, completed) {
    const root = new THREE.Group();
    root.position.set(cfg.x, 0, cfg.z);

    const legs = new THREE.Mesh(GEO.legs, SHARED_PANTS);
    legs.position.y = 0.36;
    root.add(legs);

    const bodyGroup = new THREE.Group();
    bodyGroup.position.y = 1.08;
    root.add(bodyGroup);

    const torso = new THREE.Mesh(GEO.torso, Toon.toonMat(cfg.outfit || 0x38bdf8));
    Toon.addOutline(torso, 1.07, 0x070a14);
    bodyGroup.add(torso);

    const head = new THREE.Mesh(GEO.head, SHARED_SKIN);
    Toon.addOutline(head, 1.08, 0x070a14);
    head.position.y = 0.68;
    bodyGroup.add(head);

    const hairColor = cfg.type === 'anime' ? (cfg.outfit || 0x1e1b4b) : 0x1b2238;
    const hair = new THREE.Mesh(GEO.hair, Toon.toonMat(hairColor));
    hair.position.y = 0.72;
    bodyGroup.add(hair);

    if (cfg.hat === 'cap') {
      const cap = new THREE.Mesh(GEO.cap, SHARED_DARK);
      cap.position.y = 0.94;
      bodyGroup.add(cap);
    } else if (cfg.hat === 'chef') {
      const chef = new THREE.Mesh(GEO.chefHat, SHARED_WHITE);
      chef.position.y = 1.06;
      bodyGroup.add(chef);
    } else if (cfg.hat === 'beret') {
      const beret = new THREE.Mesh(GEO.cap, Toon.toonMat(0xff2a7a));
      beret.position.set(0.05, 0.96, 0);
      beret.rotation.z = -0.2;
      bodyGroup.add(beret);
    } else if (cfg.hat === 'glasses') {
      const gl = new THREE.Mesh(GEO.glasses, SHARED_DARK);
      gl.position.set(0, 0.68, 0.26);
      bodyGroup.add(gl);
    }

    const ringColor = completed ? 0x47ff9c : (cfg.type === 'anime' ? 0xff4da6 : 0xffd53d);
    const ringMat = new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.85 });
    const ring = new THREE.Mesh(GEO.ring, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    root.add(ring);

    const gemMat = new THREE.MeshBasicMaterial({ color: ringColor });
    const gem = new THREE.Mesh(GEO.gem, gemMat);
    gem.position.y = 2.48;
    root.add(gem);

    return { root, bodyGroup, ringMat, gem, gemMat };
  }

  function buildGpsVisuals(parentGroup) {
    // 1) Floating 3D neon chevron arrow above protagonist pointing to GPS waypoint
    const arrowGroup = new THREE.Group();
    const cone = Toon.makeOutlinedMesh(
      new THREE.ConeGeometry(0.32, 0.95, 6),
      0xffd53d,
      { emissive: 0xffa600, emissiveIntensity: 0.85 },
      1.12
    );
    cone.rotation.x = Math.PI / 2; // point along +Z
    arrowGroup.add(cone);
    arrowGroup.visible = false;
    parentGroup.add(arrowGroup);
    gpsArrow = arrowGroup;

    // 2) Tall vertical GPS light pillar at target NPC
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.95, 42, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd53d, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
    );
    beacon.visible = false;
    parentGroup.add(beacon);
    gpsBeacon = beacon;
  }

  function spawnNpcs(worldGroup, fxLayer, npcList, study) {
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
    npcs = (npcList || []).map((cfg, idx) => {
      // Final safety collision resolution
      let x = cfg.x, z = cfg.z;
      if (mapApi && mapApi.resolveCollision) {
        const safe = mapApi.resolveCollision(x, z, 1.3);
        x = safe.x;
        z = safe.z;
      }
      const completed = isNpcCompleted(cfg, study);
      const model = buildNpcMesh({ ...cfg, x, z }, completed);
      // Initial facing toward Scramble Crossing
      model.root.rotation.y = Math.atan2(-x, -z);
      npcGroup.add(model.root);

      const labelEl = document.createElement('div');
      labelEl.className = `world-marker npc-bubble ${cfg.type === 'anime' ? 'anime' : 'keigo'}${completed ? ' done' : ''}`;
      labelEl.innerHTML = `<span class="nb-ico">${cfg.icon || '💬'}</span><span class="nb-name">${completed ? '✓ ' : '🎙️ '}${cfg.name}</span><span class="nb-title">${cfg.title}</span>`;
      labelEl.style.display = 'none';
      labelLayer.appendChild(labelEl);

      return {
        ...cfg,
        x,
        z,
        phase: idx * 0.7,
        completed,
        model,
        labelEl
      };
    });

    return npcs;
  }

  function refreshCompletionStates(study) {
    let doneCount = 0;
    for (const n of npcs) {
      const done = isNpcCompleted(n, study);
      if (done) doneCount++;
      if (done !== n.completed) {
        n.completed = done;
        const col = done ? 0x47ff9c : (n.type === 'anime' ? 0xff4da6 : 0xffd53d);
        n.model.ringMat.color.setHex(col);
        n.model.gemMat.color.setHex(col);
        n.labelEl.classList.toggle('done', done);
        n.labelEl.innerHTML = `<span class="nb-ico">${n.icon || '💬'}</span><span class="nb-name">${done ? '✓ ' : '🎙️ '}${n.name}</span><span class="nb-title">${n.title}</span>`;
      }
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
    if (!npcs.length) return { nearest: null, waypointDist: null };

    let nearest = null;
    let bestD = 6.2;
    const visibleCandidates = [];

    for (const n of npcs) {
      const dx = player.x - n.x;
      const dz = player.z - n.z;
      const dist = Math.hypot(dx, dz);

      // Animate nearby NPCs only (CPU saving!)
      if (dist < 48) {
        n.model.bodyGroup.position.y = 1.08 + Math.sin(time * 2.6 + n.phase) * 0.04;
        n.model.gem.rotation.y += dt * 2.4;
        n.model.gem.position.y = 2.48 + Math.sin(time * 3.4 + n.phase) * 0.12;

        // Smoothly turn to face the player when close!
        if (dist < 14) {
          const targetYaw = Math.atan2(dx, dz);
          let diff = targetYaw - n.model.root.rotation.y;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          n.model.root.rotation.y += diff * Math.min(1, dt * 6);
        }
      }

      if (dist < bestD) {
        bestD = dist;
        nearest = n;
      }

      if (!hideLabels && dist < 34) {
        visibleCandidates.push({ n, dist });
      } else {
        n.labelEl.style.display = 'none';
      }
    }

    // Show at most 7 closest NPC floating labels to keep screen clean
    visibleCandidates.sort((a, b) => a.dist - b.dist);
    for (let i = 0; i < visibleCandidates.length; i++) {
      const { n } = visibleCandidates[i];
      if (i >= 7) {
        n.labelEl.style.display = 'none';
        continue;
      }
      const p = projectToScreen(new THREE.Vector3(n.x, 3.05, n.z));
      if (p.visible) {
        n.labelEl.style.display = 'flex';
        n.labelEl.style.left = p.x + 'px';
        n.labelEl.style.top = p.y + 'px';
      } else {
        n.labelEl.style.display = 'none';
      }
    }

    // Update 3D GPS Arrow above player
    let waypointDist = null;
    if (waypoint && gpsArrow) {
      const wdx = waypoint.x - player.x;
      const wdz = waypoint.z - player.z;
      waypointDist = Math.round(Math.hypot(wdx, wdz));
      gpsArrow.position.set(player.x, 2.95 + Math.sin(time * 5) * 0.1, player.z);
      gpsArrow.rotation.y = Math.atan2(wdx, wdz);
      gpsArrow.visible = !hideLabels;
      if (waypointDist < 6) {
        setWaypoint(null);
      }
    }

    return { nearest, waypointDist };
  }

  function hideAllLabels() {
    for (const n of npcs) n.labelEl.style.display = 'none';
  }

  // GTA-Style Zoomed Real-Map Radar (centered on player)
  function drawRadar(ctx, w, h, player, camYaw, specialSpots) {
    const mapApi = window.ShibuyaMap;
    const base = mapApi && mapApi.getMinimapBase ? mapApi.getMinimapBase() : null;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;

    ctx.fillStyle = '#090e20';
    ctx.fillRect(0, 0, w, h);

    // Show ~150m x 150m window around player
    const viewMeters = 150;
    const scale = w / viewMeters;
    const cx = w / 2;
    const cy = h / 2;

    if (base) {
      const bSize = base.width;
      const pxPerM = bSize / span;
      const srcCenterX = (player.x + halfSize) * pxPerM;
      const srcCenterY = (player.z + halfSize) * pxPerM;
      const srcSpan = viewMeters * pxPerM;
      ctx.drawImage(
        base,
        srcCenterX - srcSpan / 2,
        srcCenterY - srcSpan / 2,
        srcSpan,
        srcSpan,
        0,
        0,
        w,
        h
      );
    }

    // GPS route dashed line
    if (waypoint) {
      const wx = cx + (waypoint.x - player.x) * scale;
      const wy = cy + (waypoint.z - player.z) * scale;
      ctx.save();
      ctx.strokeStyle = '#ffd53d';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(wx, wy);
      ctx.stroke();
      ctx.restore();

      ctx.strokeStyle = '#ffd53d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, 5.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw 55 NPC blips
    for (const n of npcs) {
      const rx = cx + (n.x - player.x) * scale;
      const ry = cy + (n.z - player.z) * scale;
      if (rx < -4 || rx > w + 4 || ry < -4 || ry > h + 4) continue;
      ctx.fillStyle = n.completed ? '#47ff9c' : (n.type === 'anime' ? '#ff4da6' : '#ffd53d');
      ctx.beginPath();
      ctx.arc(rx, ry, n.completed ? 2.2 : 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Special gates (Purge / Boss / Sign)
    (specialSpots || []).forEach((sp) => {
      const rx = cx + (sp.x - player.x) * scale;
      const ry = cy + (sp.z - player.z) * scale;
      if (rx < -6 || rx > w + 6 || ry < -6 || ry > h + 6) return;
      ctx.fillStyle = sp.color || '#00f0ff';
      ctx.fillRect(rx - 3, ry - 3, 6, 6);
    });

    // Player directional triangle
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-camYaw);
    ctx.fillStyle = '#00f0ff';
    ctx.strokeStyle = '#070a14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Full Interactive Shibuya Map Canvas
  function renderFullMapCanvas(canvas, player) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const mapApi = window.ShibuyaMap;
    const base = mapApi && mapApi.getFullMapBase ? mapApi.getFullMapBase() : null;
    const halfSize = (mapApi && mapApi.getHalfSize) ? mapApi.getHalfSize() : 175;
    const span = halfSize * 2;
    const toPx = (v) => ((v + halfSize) / span) * w;

    ctx.fillStyle = '#080c1c';
    ctx.fillRect(0, 0, w, h);
    if (base) ctx.drawImage(base, 0, 0, w, h);

    // Draw all 55 NPCs
    for (const n of npcs) {
      const x = toPx(n.x);
      const y = toPx(n.z);
      ctx.fillStyle = n.completed ? '#47ff9c' : (n.type === 'anime' ? '#ff4da6' : '#ffd53d');
      ctx.strokeStyle = '#070a14';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, waypoint && waypoint.id === n.id ? 6.5 : 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // GPS line
    if (waypoint) {
      ctx.save();
      ctx.strokeStyle = '#ffd53d';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(toPx(player.x), toPx(player.z));
      ctx.lineTo(toPx(waypoint.x), toPx(waypoint.z));
      ctx.stroke();
      ctx.restore();
    }

    // Player pulse dot
    const px = toPx(player.x);
    const py = toPx(player.z);
    ctx.fillStyle = '#00f0ff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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

  window.ShibuyaNpcs = {
    spawnNpcs,
    refreshCompletionStates,
    update,
    hideAllLabels,
    setWaypoint,
    getWaypoint: () => waypoint,
    getAll: () => npcs,
    drawRadar,
    renderFullMapCanvas,
    findNpcAtMapClick
  };
})();
