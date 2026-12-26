(function () {
  const THREE = window.THREE;
  const Toon = window.KotobaToon;
  const Assets = window.ShibuyaAssets;
  const RpgData = window.KotobaRpgData;

  const WORLD_HALF = 76;     // 152m x 152m textured forest floor
  const PLAY_BOUND = 57.5;   // 115m x 115m playable field (nearly 5x larger area!)
  const PLAYER_RADIUS = 0.55;
  const DEFAULT_MOB_RADIUS = 0.72;
  const SPAWN_CLEARANCE = 0.35;
  const DUNGEON_ENTRANCE = { x: 0, z: -50 };
  const SHIBUYA_GATE = { x: 0, z: 53 };
  const HARAJUKU_GATE = { x: 52, z: 6 };
  const ASAKUSA_ROAD_GATE = { x: 16, z: 50 };
  const KAIDO_ROAD_GATE = { x: -50, z: 8 };

  // Sculpted mossy hillocks (real 3D elevation & terrain silhouette) —
  // shared by scene build and solid elliptical collision helpers.
  const HILLOCKS = [
    [-46, 28, 10, 3.6, 9, true],
    [-48, -10, 11, 4.2, 10, true],
    [48, 34, 10, 3.4, 9, true],
    [49, -12, 10, 3.8, 10, true],
    [-20, -48, 10, 3.5, 8, true],
    [22, -48, 10, 3.5, 8, true],
    [45, -42, 11, 2.8, 10, true] // Scenic NE backdrop knoll behind Rest Pavilion
  ];

  function makeHillCollider(hx, hz, rx, rz) {
    return { kind: 'ellipse', x: hx, z: hz, rx, rz };
  }

  // Cycle 298: returning from the dungeon spawns right in front of the north
  // dungeon entrance (facing south into the forest); entering from Shibuya
  // spawns in front of the south Shibuya gate (facing north).
  // Phase 1: returning from Harajuku spawns in front of the east Harajuku gate
  // (facing west back into Yoyogi forest).
  function spawnFor(from) {
    if (from === 'dungeon') return { x: DUNGEON_ENTRANCE.x, z: DUNGEON_ENTRANCE.z + 5, yaw: 0 };
    if (from === 'harajuku') return { x: HARAJUKU_GATE.x - 5, z: HARAJUKU_GATE.z, yaw: -Math.PI / 2 };
    if (from === 'road_asakusa') return { x: ASAKUSA_ROAD_GATE.x, z: ASAKUSA_ROAD_GATE.z - 5, yaw: Math.PI };
    if (from === 'road_kaido') return { x: KAIDO_ROAD_GATE.x + 5, z: KAIDO_ROAD_GATE.z, yaw: Math.PI / 2 };
    return { x: SHIBUYA_GATE.x, z: SHIBUYA_GATE.z - 5, yaw: Math.PI };
  }

  let active = false;
  let labelLayer = null;
  let nodes = [];
  let mobs = [];
  let lootOrbs = [];
  let portals = [];
  let landmarks = []; // cycle 13: stamp-rally destination landmarks
  let colliders = [];
  let flameMeshes = [];
  let ambientPoints = null;
  let minimapCanvas = null;
  let questHighlightIds = new Set(); // cycle 8: tracked-quest gather targets
  let questBeacon = null;
  let visitors = []; // cycle 391: instanced Yoyogi park visitors
  let visitorInst = null;
  let polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };

  // Cycle 391 (G2/G3 + Polyfork expansion): the 115x115m Yoyogi field
  // was the largest playable area yet had no people and no Polyfork
  // props. Eight visitors walk the shrine approach, camp/bamboo trail,
  // ruins, bridges, pavilion, Kaido connector and Harajuku/pond edge.
  // Routes were sampled against colliders, stream/pond, portals,
  // gathering nodes and monster homes; speech stays near-only.
  const VISITOR_LINES = Object.freeze([
    { jp: 'ご神木の下は涼しいですね。', pronunciation: 'ごしんぼくのしたはすずしいですね。', ko: '신목 아래는 시원하네요.' },
    { jp: '池の鯉がゆっくり泳いでいます。', pronunciation: 'いけのこいがゆっくりおよいでいます。', ko: '연못 잉어가 천천히 헤엄치고 있어요.' },
    { jp: '竹林の音を聞くと落ち着きます。', pronunciation: 'ちくりんのおとをきくとおちつきます。', ko: '대나무 숲 소리를 들으면 마음이 차분해져요.' },
    { jp: '遺跡の石に苔が生えていますね。', pronunciation: 'いせきのいしにこけがはえていますね。', ko: '유적 돌에 이끼가 끼어 있네요.' },
    { jp: '橋を渡ると東屋が見えますよ。', pronunciation: 'はしをわたるとあずまやがみえますよ。', ko: '다리를 건너면 정자가 보여요.' },
    { jp: '東屋から森を眺めるのが好きです。', pronunciation: 'あずまやからもりをながめるのがすきです。', ko: '정자에서 숲을 바라보는 걸 좋아해요.' },
    { jp: '旧街道へはこの道が近道です。', pronunciation: 'きゅうかいどうへはこのみちがちかみちです。', ko: '옛 가도로는 이 길이 지름길이에요.' },
    { jp: '桜の木陰で少し休みましょう。', pronunciation: 'さくらのこかげですこしやすみましょう。', ko: '벚나무 그늘에서 조금 쉬어요.' }
  ]);
  const VISITOR_ROUTES = Object.freeze([
    [[2.8, 46], [2.8, 20], [6.5, 14], [6.5, 2], [2.8, -6], [2.8, -42]],
    [[-2.8, -42], [-2.8, -6], [-6.5, 2], [-6.5, 14], [-2.8, 20], [-2.8, 46]],
    [[-6, 40], [-16, 37], [-21, 42], [-28, 34], [-24, 18], [-24, -6]],
    [[-26, -6], [-31, -16], [-25, -30], [-14, -31], [-4, -40]],
    [[8, -14], [16, -14], [23.2, -14], [34, -20], [38, -26]],
    [[38, -26], [42, -30], [43, -21], [34, -12]],
    [[-46, 8], [-44, 3], [-39, 3], [-35, 6], [-20, 6], [-8, 6]],
    [[47, 10], [46.6, 19.5], [40, 25], [36, 27], [26, 26]]
  ].map((route) => Object.freeze(route.map((pt) => Object.freeze(pt)))));
  const POLYFORK_OUTSKIRTS_PROPS = Object.freeze([
    { file: 'pf_park-bench', src: 'slatted-park-bench-24b90b', bytes: 77964, tris: 672, prims: 1, r: 0.8,
      mounts: [{ x: -25, z: 42, rotY: 0.6 }, { x: 20, z: -8, rotY: -0.5 }] },
    { file: 'pf_signpost', src: 'signpost-ed3d77', bytes: 48908, tris: 404, prims: 3, r: 0.45,
      mounts: [{ x: -7, z: 22, rotY: -0.5 }] },
    { file: 'pf_cherry-tree', src: 'cherry-blossom-tree-3f7ab7', bytes: 72332, tris: 619, prims: 1, r: 0.8,
      mounts: [{ x: 20, z: 18, scale: 1.05 }, { x: 30, z: -22, scale: 1.1, rotY: 1.1 }] }
  ]);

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

  // Pure polyline pose (same contract as roads): clamped distance,
  // yaw follows travel direction and flips on the return leg.
  function visitorRoutePose(points, dist, dir) {
    const pts = (Array.isArray(points) && points.length >= 2)
      ? points.filter((pt) => Array.isArray(pt) && Number.isFinite(pt[0]) && Number.isFinite(pt[1]))
      : [[0, 40], [0, -40]];
    const safe = pts.length >= 2 ? pts : [[0, 40], [0, -40]];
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

  function setVisitorPart(inst, slot, x, y, z, yaw, ox, oy, oz, rx, ry, rz, sx, sy, sz) {
    if (!inst) return;
    const d = new THREE.Object3D();
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    d.position.set(x + ox * cosY + oz * sinY, y + oy, z - ox * sinY + oz * cosY);
    d.rotation.set(rx || 0, yaw + (ry || 0), rz || 0);
    d.scale.set(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz);
    d.updateMatrix();
    inst.setMatrixAt(slot, d.matrix);
  }

  function buildOutskirtsVisitors(group, grad) {
    const outfits = [0x2563eb, 0xdb2777, 0x059669, 0xd97706, 0x7c3aed, 0x0891b2, 0x65a30d, 0xdc2626];
    const pants = [0x334155, 0x475569, 0x365314, 0x44403c, 0x312e81, 0x0c4a6e, 0x3f6212, 0x450a0a];
    const hairs = [0x292524, 0x44403c, 0x1c1917, 0x78716c, 0x292524, 0x44403c, 0x1c1917, 0x292524];
    visitors = VISITOR_ROUTES.map((route, i) => {
      const total = visitorRoutePose(route, 0, 1).total;
      const routeDist = total * ((i * 0.31 + 0.16) % 1);
      const dir = i % 2 === 0 ? 1 : -1;
      const start = visitorRoutePose(route, routeDist, dir);
      return {
        id: 'outskirts_visitor_' + i, slot: i, route, routeDist, routeTotal: total,
        dir, speed: 1.35 + (i % 3) * 0.22, phase: i * 1.37,
        x: start.x, z: start.z, yaw: start.yaw,
        outfit: outfits[i], pants: pants[i], hair: hairs[i],
        lineIdx: i % VISITOR_LINES.length, bubbleCd: 4 + i * 3.1, talkT: 0,
        bubbleEl: makeLabel('ped-chat-bubble outskirts-visitor-bubble', '')
      };
    });
    const N = visitors.length;
    const whiteToon = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: grad });
    const skinMat = new THREE.MeshToonMaterial({ color: 0xffe1c6, gradientMap: grad });
    const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, side: THREE.DoubleSide });
    visitorInst = {
      shadow: new THREE.InstancedMesh(new THREE.CircleGeometry(0.58, 14), shadowMat, N),
      leg: new THREE.InstancedMesh(new THREE.BoxGeometry(0.22, 0.62, 0.24), whiteToon, N * 2),
      torso: new THREE.InstancedMesh(new THREE.BoxGeometry(0.62, 0.78, 0.36), whiteToon, N),
      arm: new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.66, 0.2), whiteToon, N * 2),
      head: new THREE.InstancedMesh(new THREE.SphereGeometry(0.34, 12, 10), skinMat, N),
      hair: new THREE.InstancedMesh(new THREE.SphereGeometry(0.37, 12, 8), whiteToon, N)
    };
    const col = new THREE.Color();
    visitors.forEach((v, i) => {
      col.setHex(v.pants);
      visitorInst.leg.setColorAt(i * 2, col); visitorInst.leg.setColorAt(i * 2 + 1, col);
      col.setHex(v.outfit);
      visitorInst.torso.setColorAt(i, col);
      visitorInst.arm.setColorAt(i * 2, col); visitorInst.arm.setColorAt(i * 2 + 1, col);
      col.setHex(v.hair);
      visitorInst.hair.setColorAt(i, col);
    });
    for (const key of Object.keys(visitorInst)) {
      if (visitorInst[key].instanceColor) visitorInst[key].instanceColor.needsUpdate = true;
      group.add(visitorInst[key]);
    }
    updateOutskirtsVisitors(0, 0, null, null);
  }

  function updateOutskirtsVisitors(dt, time, player, projectToScreen) {
    if (!visitorInst) return;
    // Cycle 435: at most two visitor bubbles on screen.
    const bubbleSlots = new Set(player
      ? visitors.map((v) => ({ slot: v.slot, d: Math.hypot(player.x - v.x, player.z - v.z) }))
        .sort((a, b) => a.d - b.d).slice(0, 2).map((e) => e.slot)
      : []);
    for (const v of visitors) {
      v.routeDist += v.dir * v.speed * dt;
      if (v.routeDist > v.routeTotal) { v.routeDist = v.routeTotal; v.dir = -1; }
      if (v.routeDist < 0) { v.routeDist = 0; v.dir = 1; }
      const rp = visitorRoutePose(v.route, v.routeDist, v.dir);
      v.x = rp.x;
      v.z = rp.z;
      v.yaw = rp.yaw;
      const sw = Math.sin(time * 7 + v.phase) * 0.55;
      const pose = Toon.pedestrianWalkPose
        ? Toon.pedestrianWalkPose(v.slot, time, v.phase, sw)
        : { armLx: -sw * 0.9, armLz: 0.14, armRx: sw * 0.9, armRz: -0.14, headX: 0, headY: 0, bob: 0 };
      const y = Math.abs(Math.sin(time * 7 + v.phase)) * 0.05 + (pose.bob || 0);
      const i = v.slot;
      setVisitorPart(visitorInst.shadow, i, v.x, 0.03, v.z, 0, 0, 0, 0, -Math.PI / 2, 0, 0);
      setVisitorPart(visitorInst.leg, i * 2, v.x, y, v.z, v.yaw, -0.16, 0.31, 0, sw, 0, 0);
      setVisitorPart(visitorInst.leg, i * 2 + 1, v.x, y, v.z, v.yaw, 0.16, 0.31, 0, -sw, 0, 0);
      setVisitorPart(visitorInst.torso, i, v.x, y, v.z, v.yaw, 0, 1.0, 0, 0, 0, 0);
      setVisitorPart(visitorInst.arm, i * 2, v.x, y, v.z, v.yaw, -0.42, 1.05, 0, pose.armLx, 0, pose.armLz);
      setVisitorPart(visitorInst.arm, i * 2 + 1, v.x, y, v.z, v.yaw, 0.42, 1.05, 0, pose.armRx, 0, pose.armRz);
      setVisitorPart(visitorInst.head, i, v.x, y, v.z, v.yaw, 0, 1.72, 0, pose.headX, pose.headY, 0);
      setVisitorPart(visitorInst.hair, i, v.x, y, v.z, v.yaw, 0, 1.86, -0.05, pose.headX, pose.headY, 0, 1, 0.72, 1);
      if (v.bubbleEl) {
        const d = player ? Math.hypot(player.x - v.x, player.z - v.z) : Infinity;
        // Cycle 435: intermittent speech (see roads-system).
        v.bubbleCd -= dt;
        if (v.talkT > 0) v.talkT -= dt;
        if (v.bubbleCd <= 0) {
          v.bubbleCd = 18 + (v.phase % 8);
          if (Math.random() < 0.5) {
            v.talkT = 4.5;
            v.lineIdx = (v.lineIdx + 1) % VISITOR_LINES.length;
          }
        }
        if (v.talkT > 0 && d < 11 && bubbleSlots.has(v.slot) && projectToScreen) {
          const line = VISITOR_LINES[v.lineIdx % VISITOR_LINES.length];
          const html = `<div class="ped-jp">${buildRubyText(line.jp, line.pronunciation)}</div><div class="ped-ko">${tr(line.ko)}</div>`;
          if (v.bubbleEl.innerHTML !== html) v.bubbleEl.innerHTML = html;
          const sp = projectToScreen(new THREE.Vector3(v.x, 2.5, v.z));
          if (sp && sp.visible) {
            v.bubbleEl.style.display = 'block';
            v.bubbleEl.style.left = sp.x + 'px';
            v.bubbleEl.style.top = sp.y + 'px';
          } else v.bubbleEl.style.display = 'none';
        } else v.bubbleEl.style.display = 'none';
      }
    }
    for (const key of Object.keys(visitorInst)) {
      if (visitorInst[key].instanceMatrix) visitorInst[key].instanceMatrix.needsUpdate = true;
    }
  }

  // Reuse already-credited Polyfork GLBs only: 3 unique files,
  // 199,204 bytes, 5 mounts, 7 expected primitive draws.
  function buildPolyforkOutskirtsProps(group) {
    let bytes = 0, draws = 0, mounts = 0;
    for (const def of POLYFORK_OUTSKIRTS_PROPS) {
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

  // Stream curve helper x(z) for cohesive water visuals, bridges, and collision
  function streamCenterX(z) {
    return 27 + Math.sin(z * 0.065) * 6.5;
  }

  function isOnBridge(x, z) {
    // South Bridge around (28.5, 24) & North Bridge around (23.2, -14)
    const b1 = Math.abs(x - streamCenterX(24)) < 6.8 && Math.abs(z - 24) < 3.4;
    const b2 = Math.abs(x - streamCenterX(-14)) < 6.8 && Math.abs(z - (-14)) < 3.4;
    return b1 || b2;
  }

  function makeForestGroundTexture() {
    const size = 1024;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const span = WORLD_HALF * 2;
    const toPx = (v) => ((v + WORLD_HALF) / span) * size;
    const sc = size / span;

    // 1. Lush warm Ghibli forest meadow base
    ctx.fillStyle = '#79c572';
    ctx.fillRect(0, 0, size, size);

    // Soft sun-dappled meadow & moss glade variations
    for (let i = 0; i < 95; i++) {
      const gx = ((i * 157 + 43) % size);
      const gz = ((i * 223 + 91) % size);
      const rad = 28 + (i % 6) * 14;
      const gr = ctx.createRadialGradient(gx, gz, 2, gx, gz, rad);
      if (i % 3 === 0) {
        gr.addColorStop(0, 'rgba(166, 230, 138, 0.50)');
        gr.addColorStop(1, 'rgba(166, 230, 138, 0)');
      } else if (i % 3 === 1) {
        gr.addColorStop(0, 'rgba(84, 162, 88, 0.36)');
        gr.addColorStop(1, 'rgba(84, 162, 88, 0)');
      } else {
        gr.addColorStop(0, 'rgba(122, 196, 108, 0.38)');
        gr.addColorStop(1, 'rgba(122, 196, 108, 0)');
      }
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.arc(gx, gz, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // Bamboo grove darker mossy floor (West)
    const bamGrad = ctx.createRadialGradient(toPx(-34), toPx(4), 10, toPx(-34), toPx(4), 26 * sc);
    bamGrad.addColorStop(0, 'rgba(56, 128, 74, 0.55)');
    bamGrad.addColorStop(1, 'rgba(56, 128, 74, 0)');
    ctx.fillStyle = bamGrad;
    ctx.beginPath(); ctx.arc(toPx(-34), toPx(4), 26 * sc, 0, Math.PI * 2); ctx.fill();

    // Northwest ancient mossy ruins stone floor
    const ruinGrad = ctx.createRadialGradient(toPx(-34), toPx(-30), 8, toPx(-34), toPx(-30), 17 * sc);
    ruinGrad.addColorStop(0, 'rgba(150, 158, 146, 0.72)');
    ruinGrad.addColorStop(0.7, 'rgba(120, 148, 118, 0.35)');
    ruinGrad.addColorStop(1, 'rgba(120, 148, 118, 0)');
    ctx.fillStyle = ruinGrad;
    ctx.beginPath(); ctx.arc(toPx(-34), toPx(-30), 17 * sc, 0, Math.PI * 2); ctx.fill();

    // 2. Winding Dirt & Woodland Side Trails
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const drawTrail = (pts, w, col) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = w * sc;
      ctx.beginPath();
      ctx.moveTo(toPx(pts[0][0]), toPx(pts[0][1]));
      for (let i = 1; i < pts.length; i++) ctx.lineTo(toPx(pts[i][0]), toPx(pts[i][1]));
      ctx.stroke();
    };

    const trails = [
      // South plaza -> SW Campfire -> West Bamboo Grove -> NW Ruins -> North Sanctuary
      [[0, 34], [-14, 34], [-22, 30], [-30, 16], [-34, 0], [-34, -28], [-18, -38], [0, -40]],
      // Central Sacred Tree -> East Bridge 1 -> East Pond Meadow -> East Bridge 2 -> NE Pavilion -> North Sanctuary
      [[0, 24], [18, 24], [38, 24], [44, 6], [42, -14], [24, -14], [34, -28], [16, -42], [0, -44]],
      // Central East-West Connector + Cycle 318 West Kaido extension
      [[-53, 8], [-32, 8], [-14, 8], [0, 8], [16, 8]],
      // Phase 1: East Forest Path -> Harajuku Walking Gate
      [[44, 6], [53, 6]],
      // Cycle 318: South-East Riverbank Path -> Asakusa Road Gate
      [[0, 48], [16, 50]]
    ];
    for (const tr of trails) {
      drawTrail(tr, 5.2, '#d5c7a3');
      drawTrail(tr, 3.8, '#e6dcc0');
    }

    // 3. Main North-South Stone Shrine Approach (参道)
    ctx.fillStyle = '#ddd3b8';
    ctx.fillRect(toPx(-4.8), toPx(-58), 9.6 * sc, 118 * sc);
    ctx.fillStyle = '#ede5ce';
    ctx.fillRect(toPx(-4.1), toPx(-58), 8.2 * sc, 118 * sc);
    // Crisp Japanese stone paving slabs along the approach
    ctx.fillStyle = '#d3c7aa';
    for (let wz = -54; wz <= 56; wz += 3.2) {
      ctx.fillRect(toPx(-3.4), toPx(wz), 3.0 * sc, 2.2 * sc);
      ctx.fillRect(toPx(0.3), toPx(wz + 1.1), 3.0 * sc, 2.2 * sc);
    }

    // 4. Central Sacred Tree Stone Plaza (0, +8) & North Dungeon Forecourt (0, -48)
    const drawStoneCircle = (wx, wz, r) => {
      ctx.fillStyle = '#e7dec6';
      ctx.beginPath(); ctx.arc(toPx(wx), toPx(wz), r * sc, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#bfb396';
      ctx.lineWidth = 3;
      ctx.stroke();
    };
    drawStoneCircle(0, 8, 9.2);
    drawStoneCircle(0, -48, 10.5);
    drawStoneCircle(0, 52, 8.2);
    drawStoneCircle(-22, 32, 6.5);
    // Phase 1: Harajuku East Gate forecourt
    ctx.fillStyle = '#f6dfe7';
    ctx.beginPath(); ctx.arc(toPx(HARAJUKU_GATE.x), toPx(HARAJUKU_GATE.z), 6.2 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#d89ab0';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Cycle 318: Asakusa Riverbank Road & Old Kaido Road forecourts
    ctx.fillStyle = '#fde6dc';
    ctx.beginPath(); ctx.arc(toPx(ASAKUSA_ROAD_GATE.x), toPx(ASAKUSA_ROAD_GATE.z), 5.6 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c83e2b';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#efe5cf';
    ctx.beginPath(); ctx.arc(toPx(KAIDO_ROAD_GATE.x), toPx(KAIDO_ROAD_GATE.z), 5.8 * sc, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#7c5a3c';
    ctx.lineWidth = 3;
    ctx.stroke();

    // 5. East Crystal Stream & Multi-Lobed Koi Pond sandy pebble banks
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let wz = -66; wz <= 66; wz += 4) {
      const wx = streamCenterX(wz);
      if (wz === -66) ctx.moveTo(toPx(wx), toPx(wz));
      else ctx.lineTo(toPx(wx), toPx(wz));
    }
    ctx.strokeStyle = '#c9bf9c';
    ctx.lineWidth = 9.4 * sc;
    ctx.stroke();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 6.8 * sc;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2.6 * sc;
    ctx.stroke();

    // Koi Pond bulge around (31, 6)
    const pondLobes = [[31, 6, 8.8], [36, 12, 6.2], [28, -1, 5.8]];
    ctx.fillStyle = '#c9bf9c';
    for (const [px, pz, pr] of pondLobes) {
      ctx.beginPath(); ctx.arc(toPx(px), toPx(pz), (pr + 1.4) * sc, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#38bdf8';
    for (const [px, pz, pr] of pondLobes) {
      ctx.beginPath(); ctx.arc(toPx(px), toPx(pz), pr * sc, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath(); ctx.arc(toPx(31), toPx(6), 4.6 * sc, 0, Math.PI * 2); ctx.fill();

    // Soft flower & moss speckles on meadow
    const fCols = ['#ff8fab', '#fde047', '#ffffff', '#c4b5fd'];
    for (let i = 0; i < 160; i++) {
      const fx = ((i * 83 + 19) % size);
      const fz = ((i * 131 + 37) % size);
      ctx.fillStyle = fCols[i % fCols.length];
      ctx.beginPath(); ctx.arc(fx, fz, 2.2, 0, Math.PI * 2); ctx.fill();
    }

    minimapCanvas = c;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  }

  // Reusable scenic builders for rich Ghibli/Zelda forest terrain features
  function makeLushTree(x, z, kind, scale, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const s = scale || 1.0;
    g.scale.setScalar(s);
    g.add(Toon.makeContactShadow(2.0, 0.58));

    const trunkMat = new THREE.MeshToonMaterial({ color: kind === 'sakura' ? 0x6f4e37 : 0x5c3d28, gradientMap: grad });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 2.9, 7), trunkMat);
    trunk.position.y = 1.45;
    g.add(trunk);

    if (kind === 'pine') {
      const pMat1 = new THREE.MeshToonMaterial({ color: 0x2d6a4f, gradientMap: grad });
      const pMat2 = new THREE.MeshToonMaterial({ color: 0x40916c, gradientMap: grad });
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(2.05, 2.9, 8), pMat1); c1.position.y = 3.1;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(1.55, 2.5, 8), pMat2); c2.position.y = 4.6;
      const c3 = new THREE.Mesh(new THREE.ConeGeometry(1.0, 1.9, 8), pMat1); c3.position.y = 5.85;
      g.add(c1, c2, c3);
    } else {
      const pal = kind === 'maple'
        ? [0xf97316, 0xfb923c, 0xea580c]
        : kind === 'sakura'
          ? [0xffb7c5, 0xffd6e0, 0xff8fab]
          : [0x52b788, 0x74c69d, 0x40916c];
      const m1 = new THREE.MeshToonMaterial({ color: pal[0], gradientMap: grad });
      const m2 = new THREE.MeshToonMaterial({ color: pal[1], gradientMap: grad });
      const m3 = new THREE.MeshToonMaterial({ color: pal[2], gradientMap: grad });
      const p1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.65, 1), m1); p1.position.set(0, 3.35, 0);
      const p2 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 1), m2); p2.position.set(1.05, 2.9, 0.55);
      const p3 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 1), m3); p3.position.set(-1.0, 2.95, -0.45);
      const p4 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), m2); p4.position.set(0.15, 4.45, -0.15);
      g.add(p1, p2, p3, p4);
    }
    return g;
  }

  function makeBoulderCluster(x, z, scale, grad, withMoss) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const s = scale || 1.0;
    g.scale.setScalar(s);
    g.add(Toon.makeContactShadow(2.2, 0.55));
    const rockMat = new THREE.MeshToonMaterial({ color: 0x7c858e, gradientMap: grad });
    const rockDark = new THREE.MeshToonMaterial({ color: 0x5c6670, gradientMap: grad });
    const mossMat = new THREE.MeshToonMaterial({ color: 0x52b788, gradientMap: grad });

    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), rockMat);
    Toon.addOutline(r1, 1.04, 0x2d2424);
    r1.scale.set(1.2, 0.85, 1.0);
    r1.position.set(0, 0.85, 0);
    r1.rotation.set(0.2, 0.7, 0.1);

    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), rockDark);
    Toon.addOutline(r2, 1.05, 0x2d2424);
    r2.scale.set(1.1, 0.75, 1.0);
    r2.position.set(1.15, 0.5, 0.55);

    const r3 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), rockMat);
    r3.position.set(-1.05, 0.42, -0.4);
    g.add(r1, r2, r3);

    if (withMoss !== false) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 1), mossMat);
      m.scale.set(1.3, 0.35, 1.1);
      m.position.set(0.1, 1.68, 0.05);
      g.add(m);
    }
    return g;
  }

  function makeHillMound(x, z, rx, ry, rz, grad, withCliff) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const grassMat = new THREE.MeshToonMaterial({ color: 0x67b964, gradientMap: grad });
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52), grassMat);
    mound.scale.set(rx, ry, rz);
    g.add(mound);
    if (withCliff) {
      const rockMat = new THREE.MeshToonMaterial({ color: 0x8a817c, gradientMap: grad });
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(Math.min(rx, rz) * 0.32, 0), rockMat);
        cr.position.set(Math.cos(a) * rx * 0.65, ry * 0.28, Math.sin(a) * rz * 0.65);
        cr.scale.set(1.1, 0.72, 1.0);
        g.add(cr);
      }
    }
    return g;
  }

  function makeArchedBridge(x, z, yaw, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw || 0;
    const redMat = new THREE.MeshToonMaterial({ color: 0xd62828, gradientMap: grad });
    const woodMat = new THREE.MeshToonMaterial({ color: 0xb07d52, gradientMap: grad });
    const goldMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });

    // Gently arched wooden deck planks spanning 10.5m across stream!
    const segs = 9;
    for (let i = 0; i < segs; i++) {
      const t = (i / (segs - 1)) - 0.5; // -0.5..+0.5
      const px = t * 9.8;
      const py = 0.14 + Math.cos(t * Math.PI) * 0.55;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 4.2), woodMat);
      plank.position.set(px, py, 0);
      plank.rotation.z = -Math.sin(t * Math.PI) * 0.16;
      g.add(plank);
    }
    // Iconic vermilion bridge railings & golden giboshi finials on both sides!
    for (const sz of [-2.05, 2.05]) {
      for (let i = 0; i < 5; i++) {
        const t = (i / 4) - 0.5;
        const px = t * 9.4;
        const py = 0.14 + Math.cos(t * Math.PI) * 0.55;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.25, 8), redMat);
        post.position.set(px, py + 0.58, sz);
        g.add(post);
        if (i === 0 || i === 2 || i === 4) {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), goldMat);
          cap.position.set(px, py + 1.26, sz);
          g.add(cap);
        }
      }
      const railL = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.12, 0.12), redMat);
      railL.position.set(-2.35, 1.48, sz);
      railL.rotation.z = 0.11;
      const railR = railL.clone();
      railR.position.x = 2.35;
      railR.rotation.z = -0.11;
      g.add(railL, railR);
    }
    return g;
  }

  function makeBambooCluster(x, z, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const bMat1 = new THREE.MeshToonMaterial({ color: 0x4ade80, gradientMap: grad });
    const bMat2 = new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad });
    const leafMat = new THREE.MeshToonMaterial({ color: 0x16a34a, gradientMap: grad });
    const offsets = [[-0.6, -0.4, 5.2], [0.5, -0.5, 6.0], [0.1, 0.6, 4.8], [-0.7, 0.5, 5.6], [0.75, 0.2, 4.4]];
    offsets.forEach(([bx, bz, bh], idx) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, bh, 7), idx % 2 === 0 ? bMat1 : bMat2);
      stalk.position.set(bx, bh / 2, bz);
      stalk.rotation.z = (idx - 2) * 0.035;
      g.add(stalk);
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), leafMat);
      tuft.scale.set(1.2, 0.5, 1.2);
      tuft.position.set(bx, bh - 0.35, bz);
      g.add(tuft);
    });
    return g;
  }

  function makeSacredTree(x, z, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(Toon.makeContactShadow(5.2, 0.6));

    // Low circular stone curb surrounding sacred tree
    const curb = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(3.5, 3.7, 0.45, 16), 0xcbc2b0, {}, 1.03);
    curb.position.y = 0.22;
    const mossBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.48, 16), new THREE.MeshToonMaterial({ color: 0x52b788, gradientMap: grad }));
    mossBase.position.y = 0.24;
    g.add(curb, mossBase);

    // Thick gnarled sacred trunk
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x5c3a21, gradientMap: grad });
    const trunk = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.95, 1.48, 4.8, 10), 0x5c3a21, {}, 1.03);
    trunk.position.y = 2.5;
    g.add(trunk);

    // Traditional white shimenawa sacred rope + zigzag paper shide talismans!
    const rope = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.16, 8, 20), Toon.toonMat(0xf5ebe0));
    rope.rotation.x = Math.PI / 2;
    rope.position.y = 2.05;
    g.add(rope);
    const shideMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.62), shideMat);
      sh.position.set(Math.sin(a) * 1.32, 1.65, Math.cos(a) * 1.32);
      sh.rotation.y = a;
      g.add(sh);
    }

    // Lush grand pink-and-emerald sacred canopy
    const cCols = [0xffb7c5, 0xffd6e0, 0xff8fab, 0xffc8dd];
    const puffs = [
      [0, 5.8, 0, 3.0], [2.2, 5.1, 1.2, 2.2], [-2.1, 5.2, 1.0, 2.2],
      [1.4, 5.3, -2.0, 2.1], [-1.6, 5.0, -1.8, 2.0], [0.2, 7.2, 0.1, 1.9]
    ];
    puffs.forEach(([px, py, pz, pr], idx) => {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(pr, 1), new THREE.MeshToonMaterial({ color: cCols[idx % cCols.length], gradientMap: grad }));
      m.position.set(px, py, pz);
      g.add(m);
    });
    return g;
  }

  function makeShrinePavilion(x, z, grad) {
    // Traditional Japanese wooden rest pavilion (東屋 / Azumaya)
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.add(Toon.makeContactShadow(3.6, 0.55));
    const woodMat = new THREE.MeshToonMaterial({ color: 0x7f5539, gradientMap: grad });
    const floor = Toon.makeOutlinedMesh(new THREE.BoxGeometry(5.2, 0.35, 5.2), 0xd4a373, {}, 1.03);
    floor.position.y = 0.18;
    g.add(floor);
    for (const px of [-2.1, 2.1]) {
      for (const pz of [-2.1, 2.1]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 8), woodMat);
        p.position.set(px, 1.85, pz);
        g.add(p);
      }
    }
    const roof = Toon.makeOutlinedMesh(new THREE.ConeGeometry(4.3, 1.9, 4), 0x334155, {}, 1.03);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.25;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd166 }));
    finial.position.y = 5.25;
    const bench = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.9), woodMat);
    bench.position.set(0, 0.55, -0.9);
    g.add(roof, finial, bench);
    return g;
  }

  function makeChozuyaBasin(x, z, grad) {
    // Traditional Shinto stone water purification pavilion (手水舎)
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const woodMat = new THREE.MeshToonMaterial({ color: 0x7f5539, gradientMap: grad });
    const basin = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.2, 0.95, 1.35), 0x94a3b8, {}, 1.04);
    basin.position.y = 0.48;
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.95), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.97;
    g.add(basin, water);
    for (const px of [-1.25, 1.25]) {
      for (const pz of [-0.75, 0.75]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 2.6, 7), woodMat);
        p.position.set(px, 1.3, pz);
        g.add(p);
      }
    }
    const roof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.2, 0.25, 2.2), 0x334155, {}, 1.04);
    roof.position.y = 2.65;
    g.add(roof);
    return g;
  }

  function makeEmaRack(x, z, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = -0.35;
    const woodMat = new THREE.MeshToonMaterial({ color: 0x8d6346, gradientMap: grad });
    for (const px of [-1.35, 1.35]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.3, 7), woodMat);
      p.position.set(px, 1.15, 0);
      g.add(p);
    }
    const roof = Toon.makeOutlinedMesh(new THREE.BoxGeometry(3.2, 0.2, 0.72), 0x475569, {}, 1.04);
    roof.position.y = 2.32;
    g.add(roof);
    const cols = [0xfef3c7, 0xffd6e0, 0xbae6fd, 0xd9f99d];
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 5; col++) {
        const ema = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.05), Toon.toonMat(cols[(row * 5 + col) % cols.length]));
        ema.position.set(-0.96 + col * 0.48, 1.15 + row * 0.48, 0);
        g.add(ema);
      }
    }
    return g;
  }

  function makeRuinsSet(x, z, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x8f98a0, gradientMap: grad });
    const mossMat = new THREE.MeshToonMaterial({ color: 0x52b788, gradientMap: grad });
    // Broken stone pillars & mossy lintel arch
    const pillars = [
      [-4.2, -2.5, 3.6], [4.2, -2.5, 2.9], [-3.8, 3.2, 2.1], [3.6, 3.0, 1.6]
    ];
    pillars.forEach(([px, pz, ph]) => {
      const pil = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.95, ph, 0.95), 0x8f98a0, {}, 1.04);
      pil.position.set(px, ph / 2, pz);
      g.add(pil);
      const cap = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), mossMat);
      cap.scale.set(1.2, 0.4, 1.2);
      cap.position.set(px, ph + 0.1, pz);
      g.add(cap);
    });
    // Ancient mossy altar with glowing cyan crystal
    const altar = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.6, 0.85, 1.8), 0x7c858e, {}, 1.04);
    altar.position.set(0, 0.42, -2.8);
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    crystal.scale.set(0.7, 1.5, 0.7);
    crystal.position.set(0, 1.65, -2.8);
    g.add(altar, crystal);
    return g;
  }

  function makeCampSite(x, z, grad) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const trunkMat = new THREE.MeshToonMaterial({ color: 0x6f4e37, gradientMap: grad });
    const stoneMat = new THREE.MeshToonMaterial({ color: 0x7c858e, gradientMap: grad });

    // Stone firepit circle
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), stoneMat);
      st.position.set(Math.cos(a) * 0.92, 0.18, Math.sin(a) * 0.92);
      g.add(st);
    }
    // Crossed firewood logs
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.35, 7), trunkMat);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = (i * Math.PI) / 3;
      log.position.y = 0.22;
      g.add(log);
    }
    // Animated dual-layer flame
    const fOuter = new THREE.Mesh(new THREE.ConeGeometry(0.48, 1.15, 8), new THREE.MeshBasicMaterial({ color: 0xff7b29 }));
    fOuter.position.y = 0.75;
    const fInner = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.72, 7), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    fInner.position.y = 0.62;
    g.add(fOuter, fInner);
    flameMeshes.push(fOuter, fInner);

    // Log bench seats beside fire
    const seat1 = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.28, 0.28, 2.2, 8), 0x8d6346, {}, 1.05);
    seat1.rotation.z = Math.PI / 2;
    seat1.position.set(0, 0.28, 2.35);
    g.add(seat1);

    // Cozy A-frame explorer canvas tent behind campfire!
    const tent = Toon.makeOutlinedMesh(new THREE.ConeGeometry(2.3, 2.4, 4), 0xfef3c7, {}, 1.03);
    tent.rotation.y = Math.PI / 4;
    tent.position.set(-2.9, 1.2, -2.4);
    const tentDoor = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.65, 3), new THREE.MeshToonMaterial({ color: 0x3b2f2f, gradientMap: grad }));
    tentDoor.position.set(-1.95, 0.82, -1.45);
    tentDoor.rotation.y = Math.PI * 0.25;
    g.add(tent, tentDoor);
    return g;
  }

  function applyTint(root, tint) {
    if (!root || !tint) return;
    const tintColor = new THREE.Color(tint);
    root.traverse((node) => {
      if (!node.isMesh || !node.material) return;
      const mats = Array.isArray(node.material) ? node.material : [node.material];
      const cloned = mats.map((mat) => {
        const c = mat.clone();
        if (c.color) c.color.lerp(tintColor, 0.55);
        if (c.emissive) c.emissive.lerp(tintColor, 0.18);
        return c;
      });
      node.material = Array.isArray(node.material) ? cloned : cloned[0];
    });
  }

  function makeMobVisual(mobDef) {
    const group = new THREE.Group();
    const grad = Toon.getToonGradient();

    const fb = new THREE.Mesh(
      new THREE.SphereGeometry(0.45, 10, 8),
      new THREE.MeshToonMaterial({ color: mobDef.color || 0x475569, gradientMap: grad })
    );
    fb.position.y = 0.55;
    group.add(fb);

    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(mobDef.radius || 0.72, 14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    group.add(sh);

    const teleMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const tele = new THREE.Mesh(new THREE.RingGeometry(0.45, 1.5, 24), teleMat);
    tele.rotation.x = -Math.PI / 2;
    tele.position.y = 0.06;
    group.add(tele);

    const modelHolder = new THREE.Group();
    modelHolder.scale.setScalar(mobDef.scale || 1.0);
    group.add(modelHolder);

    const flashMats = [];
    if (fb.material.emissive) flashMats.push({ mat: fb.material, hex: fb.material.emissive.getHex(), inten: 1 });
    if (Assets && mobDef.model) {
      Assets.loadAsset(mobDef.model).then((tpl) => {
        if (!tpl || !group.parent) return;
        fb.visible = false;
        const clone = tpl.clone(true);
        applyTint(clone, mobDef.tint);
        clone.traverse((node) => {
          if (!node.isMesh || !node.material) return;
          const mats = Array.isArray(node.material) ? node.material : [node.material];
          const cloned = mats.map((mat) => {
            const c = mat.clone();
            if (c.emissive) flashMats.push({ mat: c, hex: c.emissive.getHex(), inten: c.emissiveIntensity == null ? 1 : c.emissiveIntensity });
            return c;
          });
          node.material = Array.isArray(node.material) ? cloned : cloned[0];
        });
        modelHolder.add(clone);
      });
    }

    return { group, modelHolder, tele, teleMat, flashMats };
  }

  function buildGatheringNodeVisual(itemId) {
    const holder = new THREE.Group();
    const grad = Toon.getToonGradient();

    // Soft golden highlight ring on ground
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.74, 20),
      new THREE.MeshBasicMaterial({ color: 0xe9b44c, transparent: true, opacity: 0.78, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    holder.add(ring);

    const itemBody = new THREE.Group();
    holder.add(itemBody);

    if (itemId === 'yakusou' && Assets) {
      Assets.mount('dng_herb', itemBody, { y: 0.02, scale: 1.3 });
    } else if (itemId === 'kinoko' && Assets) {
      Assets.mount('dng_mushroom', itemBody, { y: 0.02, scale: 1.4 });
    } else if (itemId === 'take') {
      const bMat = new THREE.MeshToonMaterial({ color: 0x4ade80, gradientMap: grad });
      [[-0.18, 0], [0.16, 0.12], [0.02, -0.18]].forEach(([bx, bz], idx) => {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.7 + idx * 0.35, 8), bMat);
        stalk.position.set(bx, 0.85 + idx * 0.17, bz);
        itemBody.add(stalk);
      });
    } else if (['donguri', 'momiji', 'ichigo', 'kuri', 'hachimitsu'].includes(itemId)) {
      const conf = {
        donguri: { body: 0xb07d52, cap: 0x5c3d28 },
        momiji: { body: 0xdc2626, cap: 0xf97316 },
        ichigo: { body: 0xe11d48, cap: 0x22c55e },
        kuri: { body: 0x92400e, cap: 0xfde68a },
        hachimitsu: { body: 0xf59e0b, cap: 0xfbbf24 }
      }[itemId];
      const bodyMat = new THREE.MeshToonMaterial({ color: conf.body, gradientMap: grad, emissive: conf.body, emissiveIntensity: 0.18 });
      const capMat = new THREE.MeshToonMaterial({ color: conf.cap, gradientMap: grad });
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        const px = Math.cos(a) * 0.3;
        const pz = Math.sin(a) * 0.3;
        let body;
        if (itemId === 'momiji') {
          body = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.1, 5), bodyMat);
          body.rotation.x = Math.PI;
        } else if (itemId === 'hachimitsu') {
          body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.23, 0.34, 6), bodyMat);
        } else if (itemId === 'ichigo') {
          body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.42, 9), bodyMat);
          body.rotation.x = Math.PI;
        } else {
          body = new THREE.Mesh(new THREE.SphereGeometry(0.21, 9, 7), bodyMat);
          body.scale.y = 1.18;
        }
        body.position.set(px, 0.28 + (i % 2) * 0.14, pz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), capMat);
        cap.scale.set(1.15, 0.5, 1.15);
        cap.position.set(px, 0.52 + (i % 2) * 0.14, pz);
        itemBody.add(body, cap);
      }
    } else {
      const pMat = new THREE.MeshToonMaterial({ color: 0xff8fab, gradientMap: grad, emissive: 0xff5c8a, emissiveIntensity: 0.25 });
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 6), pMat);
        p.scale.set(1.25, 0.42, 1.0);
        p.position.set(Math.cos(a) * 0.26, 0.18 + (i % 2) * 0.12, Math.sin(a) * 0.26);
        itemBody.add(p);
      }
    }
    return { holder, ring, itemBody };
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
    if (Toon && Toon.disposeTree) Toon.disposeTree(group);
    while (group.children.length) group.remove(group.children[0]);
    if (labelLayer && labelLayer.parentNode) labelLayer.parentNode.removeChild(labelLayer);
    labelLayer = null;
    nodes = [];
    mobs = [];
    lootOrbs = [];
    portals = [];
    landmarks = [];
    colliders = [];
    flameMeshes = [];
    ambientPoints = null;
    questBeacon = null;
    visitors = [];
    visitorInst = null;
    polyforkStats = { glbBytes: 0, glbDraws: 0, glbMounts: 0 };
  }

  function enter(group, fxLayer, opts) {
    clear(group);
    active = true;
    const grad = Toon.getToonGradient();
    const ico = (name) => (window.KotobaIcon ? window.KotobaIcon(name) : '');

    labelLayer = document.createElement('div');
    labelLayer.id = 'outskirts-label-layer';
    labelLayer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:7;overflow:hidden;';
    fxLayer.appendChild(labelLayer);

    // 1. Vast Outer Forest Horizon Skirt + Distant Rolling Wooded Hills (ZERO void edges!)
    const outerSkirt = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 520),
      new THREE.MeshToonMaterial({ color: 0x5ca85a, gradientMap: grad })
    );
    outerSkirt.rotation.x = -Math.PI / 2;
    outerSkirt.position.y = -0.18;
    group.add(outerSkirt);

    // Distant scenic rolling green/blue-tinted forest hills ringing the horizon
    // (kept strictly outside PLAY_BOUND so none protrude uncollided into the field)
    const hillCols = [0x4c9a57, 0x3d8b52, 0x5aa662, 0x62af6a];
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const rx = 28 + (i % 4) * 10;
      const ry = 12 + (i % 5) * 4.5;
      const rz = 24 + (i % 3) * 9;
      let dist = 94 + (i % 3) * 22;
      let hx = Math.cos(a) * dist;
      let hz = Math.sin(a) * dist;
      while (true) {
        const cx = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, hx));
        const cz = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, hz));
        if (Math.hypot((cx - hx) / rx, (cz - hz) / rz) >= 1.04) break;
        dist += 6;
        hx = Math.cos(a) * dist;
        hz = Math.sin(a) * dist;
      }
      const hill = new THREE.Mesh(
        new THREE.SphereGeometry(1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshToonMaterial({ color: hillCols[i % hillCols.length], gradientMap: grad })
      );
      hill.scale.set(rx, ry, rz);
      hill.position.set(hx, -0.3, hz);
      group.add(hill);
    }

    // 2. Crisp 152m x 152m Forest Ground
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2),
      new THREE.MeshToonMaterial({ map: makeForestGroundTexture(), gradientMap: grad })
    );
    ground.rotation.x = -Math.PI / 2;
    group.add(ground);

    // 3. Scenic East Koi Pond Lily Pads, Pink Lotus Blooms & Two Walkable Vermilion Drum Bridges!
    const lilyMat = new THREE.MeshToonMaterial({ color: 0x22c55e, gradientMap: grad });
    const lotusMat = new THREE.MeshToonMaterial({ color: 0xff8fab, gradientMap: grad });
    const reedMat = new THREE.MeshToonMaterial({ color: 0x4d7c0f, gradientMap: grad });
    const lilies = [[30, 5], [33, 8], [28, 9], [35, 11], [29, -1], [32, 3], [26, 15], [36, 14]];
    lilies.forEach(([lx, lz], idx) => {
      const pad = new THREE.Mesh(new THREE.CircleGeometry(0.62 + (idx % 3) * 0.14, 12, 0, Math.PI * 1.85), lilyMat);
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = idx * 1.2;
      pad.position.set(lx, 0.05, lz);
      group.add(pad);
      if (idx % 2 === 0) {
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), lotusMat);
        fl.scale.set(1.2, 0.65, 1.2);
        fl.position.set(lx, 0.16, lz);
        group.add(fl);
      }
    });
    // Pond shoreline rocks & reeds + deep-water colliders
    const pondRocks = [[22.5, 6, 1.1], [39.5, 6, 1.3], [36, 18.5, 1.0], [24, -4, 0.95], [40.5, 14, 1.15]];
    pondRocks.forEach(([rx, rz, rs]) => {
      group.add(makeBoulderCluster(rx, rz, rs, grad, true));
      colliders.push({ x: rx, z: rz, r: 1.5 * rs });
    });
    // Pond water colliders (leaves bridges & banks completely walkable!)
    colliders.push({ x: 31, z: 6, r: 7.5 }, { x: 36, z: 12, r: 5.0 }, { x: 28, z: -1, r: 4.5 });
    // Shoreline cattail reeds
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const rx = 31 + Math.cos(a) * 9.5;
      const rz = 6 + Math.sin(a) * 9.2;
      const reed = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.25, 5), reedMat);
      reed.position.set(rx, 0.62, rz);
      reed.rotation.z = Math.sin(i) * 0.12;
      group.add(reed);
    }
    // Two Arched Vermilion Japanese Wooden Bridges spanning the Eastern Stream!
    group.add(makeArchedBridge(streamCenterX(24), 24, 0.04, grad));
    group.add(makeArchedBridge(streamCenterX(-14), -14, -0.08, grad));

    // 4. Grand Central Sacred Tree Plaza (ご神木広場 at 0, +8) + Chozuya & Ema Rack!
    group.add(makeSacredTree(0, 8, grad));
    colliders.push({ x: 0, z: 8, r: 3.6 });
    group.add(makeChozuyaBasin(-10.5, 11.5, grad));
    colliders.push({ x: -10.5, z: 11.5, r: 1.8 });
    group.add(makeEmaRack(10.5, 11.5, grad));
    colliders.push({ x: 10.5, z: 11.5, r: 1.6 });

    // 5. Vermilion Torii Gates & Stone Lanterns framing the Grand North-South Shrine Approach!
    if (Assets) {
      [42, 26, -10, -26, -42].forEach((tz) => {
        Assets.mount('dng_torii', group, { x: 0, y: 0, z: tz, scale: 1.32 });
      });
      const lanternZ = [48, 34, 18, -4, -18, -34, -46];
      lanternZ.forEach((lz) => {
        Assets.mount('prop_stone_lantern', group, { x: -5.4, y: 0, z: lz, scale: 1.08 });
        Assets.mount('prop_stone_lantern', group, { x: 5.4, y: 0, z: lz, scale: 1.08 });
      });
    }

    // 6. Raised Sculpted Hillocks, Cliff Boulders, Ruins, Bamboo Grove & Sakura Rest Pavilion!
    // Every hillock registers a full elliptical solid collider matching its visual footprint.
    HILLOCKS.forEach(([hx, hz, rx, ry, rz, cliff]) => {
      group.add(makeHillMound(hx, hz, rx, ry, rz, grad, cliff));
      colliders.push(makeHillCollider(hx, hz, rx, rz));
    });

    // Northeast Wooden Rest Pavilion (東屋) cleanly grounded beside the scenic trail!
    group.add(makeShrinePavilion(35, -30, grad));
    colliders.push({ x: 35, z: -30, r: 2.6 });

    // Northwest Ancient Mossy Shrine Ruins!
    group.add(makeRuinsSet(-34, -30, grad));
    colliders.push({ x: -34, z: -32.8, r: 2.2 });

    // West Bamboo Grove Clusters
    const bambooSpots = [
      [-28, 14], [-36, 12], [-42, 6], [-26, 2], [-38, -2], [-30, -10], [-42, -16], [-24, -14], [-18, 2]
    ];
    bambooSpots.forEach(([bx, bz]) => {
      group.add(makeBambooCluster(bx, bz, grad));
      colliders.push({ x: bx, z: bz, r: 1.25 });
    });

    // Sculpted Mossy Boulder Formations & Tactical Cover Rocks across field!
    const boulders = [
      [-14, 22, 1.15], [14, 34, 1.2], [-18, -6, 1.25], [16, -24, 1.3],
      [-16, -34, 1.15], [12, -38, 1.25], [-42, 20, 1.4], [44, 18, 1.35],
      [-10, -52, 1.5], [10, -52, 1.5], [-28, -42, 1.3], [28, -40, 1.25]
    ];
    boulders.forEach(([bx, bz, bs]) => {
      group.add(makeBoulderCluster(bx, bz, bs, grad, true));
      colliders.push({ x: bx, z: bz, r: 1.55 * bs });
    });

    // Fallen mossy tree logs (scenic woodland details!)
    const logMat = new THREE.MeshToonMaterial({ color: 0x6f4e37, gradientMap: grad });
    [[-16, 18, 0.5], [18, -3, -0.4], [-26, -22, 0.8]].forEach(([lx, lz, yaw]) => {
      const log = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.32, 0.38, 3.6, 8), 0x6f4e37, {}, 1.05);
      log.rotation.z = Math.PI / 2;
      log.rotation.y = yaw;
      log.position.set(lx, 0.34, lz);
      group.add(log);
      colliders.push({ x: lx, z: lz, r: 1.2 });
    });

    // 7. Dense Multi-Tiered Perimeter Forest + Scenic Inner Grove Trees (Sakura, Pine, Maple!)
    const treeKinds = ['sakura', 'pine', 'green', 'sakura', 'maple', 'pine'];
    for (let i = 0; i < 64; i++) {
      const a = (Math.PI * 2 * i) / 64;
      const dist = 61 + (i % 3) * 3.8;
      const tx = Math.cos(a) * dist;
      const tz = Math.sin(a) * dist;
      if (Math.abs(tx) < 7.5 && (tz > 50 || tz < -50)) continue;
      if (tx > 50 && Math.abs(tz - HARAJUKU_GATE.z) < 8.5) continue;
      if (tx < -50 && Math.abs(tz - KAIDO_ROAD_GATE.z) < 8.5) continue;
      group.add(makeLushTree(tx, tz, treeKinds[i % treeKinds.length], 1.1 + (i % 4) * 0.16, grad));
    }

    const innerTrees = [
      [-17, 46, 'sakura', 1.15], [14, 42, 'sakura', 1.1],
      [-34, 38, 'pine', 1.2], [-14, 28, 'maple', 1.05],
      [15, 16, 'sakura', 1.1], [44, 24, 'pine', 1.2],
      [44, -2, 'maple', 1.1], [46, -26, 'sakura', 1.25],
      [30, -38, 'sakura', 1.15], [24, -26, 'green', 1.05],
      [-22, -22, 'pine', 1.15], [-44, -28, 'maple', 1.15],
      [-14, -44, 'sakura', 1.1], [14, -44, 'sakura', 1.1],
      [-38, 26, 'green', 1.1], [14, -12, 'maple', 1.0]
    ];
    innerTrees.forEach(([tx, tz, kind, sc]) => {
      group.add(makeLushTree(tx, tz, kind, sc, grad));
      colliders.push({ x: tx, z: tz, r: 1.15 * sc });
    });

    // Lush meadow wildflower tufts & shrubs
    const shrubMat = new THREE.MeshToonMaterial({ color: 0x52b788, gradientMap: grad });
    const flCols = [0xff8fab, 0xfde047, 0xffffff, 0xc4b5fd];
    for (let i = 0; i < 42; i++) {
      const ang = i * 2.39996;
      const rad = 11 + Math.sqrt(i / 42) * 44;
      const fx = Math.cos(ang) * rad;
      const fz = Math.sin(ang) * rad;
      if (Math.abs(fx) < 6.5) continue;
      if (Math.hypot(fx - 31, fz - 6) < 11) continue;
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.12, 0), shrubMat);
      bush.scale.set(1.3, 0.55, 1.2);
      bush.position.set(fx, 0.22, fz);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.15, 6, 5), Toon.toonMat(flCols[i % flCols.length]));
      fl.position.set(fx + 0.22, 0.42, fz - 0.12);
      group.add(bush, fl);
    }

    // 8. Drifting Sakura Petals & Golden Forest Fireflies!
    const pCount = 180;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 124;
      pPos[i * 3 + 1] = 0.8 + Math.random() * 14;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 124;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    ambientPoints = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffd6e0, size: 0.36, transparent: true, opacity: 0.85, depthWrite: false })
    );
    group.add(ambientPoints);

    // 9. Glowing Portal Pads: South Return to Shibuya, North 20F Dungeon Sanctuary, SW Campfire Rest!
    const makePad = (x, z, col, rad) => {
      const r = rad || 2.3;
      const pad = new THREE.Mesh(
        new THREE.CircleGeometry(r, 24),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.34, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(x, 0.06, z);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(r - 0.22, r + 0.18, 28),
        new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, 0.08, z);
      group.add(pad, ring);
    };

    // North Dungeon Entrance Sanctuary (0, -50)
    makePad(0, -50, 0x8fb4c2, 2.8);
    if (Assets) Assets.mount('dng_ladder', group, { x: 0, y: 0, z: -50.6, scale: 1.45 });
    const pDungeon = {
      id: 'enter_dungeon', x: 0, z: -50, r: 4.2,
      jpLabel: '迷宮', subLabel: '지하 미궁 20층',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('sword')}</span><span class="nb-name">言霊ダンジョン (20층 미궁)</span><span class="nb-title">입장 / 엘리베이터</span>`)
    };
    pDungeon.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pDungeon });
      }
    });
    portals.push(pDungeon);

    // South Return Gate to Shibuya Town (0, +53)
    makePad(0, 53, 0xffd166, 2.6);
    const pShibuya = {
      id: 'return_shibuya', x: 0, z: 53, r: 4.2,
      jpLabel: '渋谷', subLabel: '시부야 마을 복귀',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('city')}</span><span class="nb-name">渋谷タウン (시작의 마을)</span><span class="nb-title">돌아가기</span>`)
    };
    pShibuya.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pShibuya });
      }
    });
    portals.push(pShibuya);

    // SW Traveler's Campfire Rest Sanctuary (-22, +32)
    makePad(-22, 32, 0x8fc79b, 2.4);
    group.add(makeCampSite(-22, 32, grad));
    const pCamp = {
      id: 'outskirts_camp', x: -22, z: 32, r: 4.0,
      jpLabel: '休憩', subLabel: '모닥불 휴식 & 회복',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('flame')}</span><span class="nb-name">요요기 모닥불 쉼터</span><span class="nb-title">HP/SP 회복</span>`)
    };
    pCamp.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pCamp });
      }
    });
    portals.push(pCamp);

    // Phase 1: East Walking Gate to Harajuku (52, +6)
    makePad(HARAJUKU_GATE.x, HARAJUKU_GATE.z, 0xff8fab, 2.6);
    {
      const arch = new THREE.Group();
      arch.position.set(HARAJUKU_GATE.x + 1.8, 0, HARAJUKU_GATE.z);
      const pinkMat = Toon.toonMat(0xf4a7c1);
      const mintMat = Toon.toonMat(0x8ee3c8);
      const creamMat = Toon.toonMat(0xfff5f8);
      for (const sz of [-2.4, 2.4]) {
        const post = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.28, 4.4, 8), 0xfff5f8, {}, 1.05);
        post.position.set(0, 2.2, sz);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), pinkMat);
        cap.position.set(0, 4.55, sz);
        arch.add(post, cap);
      }
      const beam = Toon.makeOutlinedMesh(new THREE.BoxGeometry(0.55, 0.72, 5.8), 0xf4a7c1, {}, 1.04);
      beam.position.set(0, 4.35, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 5.9), mintMat);
      trim.position.set(0, 3.92, 0);
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 96;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = '#fff5f8';
      sctx.fillRect(0, 0, 256, 96);
      sctx.strokeStyle = '#f472b6';
      sctx.lineWidth = 6;
      sctx.strokeRect(4, 4, 248, 88);
      sctx.fillStyle = '#db2777';
      sctx.font = 'bold 34px sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText('原宿 · 竹下通り', 128, 48);
      sctx.fillStyle = '#0d9488';
      sctx.font = 'bold 20px sans-serif';
      sctx.fillText('HARAJUKU  →', 128, 78);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 1.45),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      signBoard.position.set(-0.34, 4.42, 0);
      signBoard.rotation.y = -Math.PI / 2;
      arch.add(beam, trim, signBoard);
      group.add(arch);
      colliders.push({ x: HARAJUKU_GATE.x + 1.8, z: HARAJUKU_GATE.z - 2.4, r: 0.7 });
      colliders.push({ x: HARAJUKU_GATE.x + 1.8, z: HARAJUKU_GATE.z + 2.4, r: 0.7 });
    }
    const pHarajuku = {
      id: 'enter_harajuku', x: HARAJUKU_GATE.x, z: HARAJUKU_GATE.z, r: 4.2,
      jpLabel: '原宿', subLabel: '하라주쿠 거리',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('map')}</span><span class="nb-name">原宿・竹下通り (하라주쿠)</span><span class="nb-title">도보 이동</span>`)
    };
    pHarajuku.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pHarajuku });
      }
    });
    portals.push(pHarajuku);

    // Cycle 318: South-East Riverbank Trail Gate -> Asakusa Road (16, 50)
    makePad(ASAKUSA_ROAD_GATE.x, ASAKUSA_ROAD_GATE.z, 0xc83e2b, 2.5);
    {
      const arch = new THREE.Group();
      arch.position.set(ASAKUSA_ROAD_GATE.x, 0, ASAKUSA_ROAD_GATE.z + 1.8);
      const redMat = Toon.toonMat(0xc83e2b);
      const goldMat = Toon.toonMat(0xeab308);
      for (const sx of [-2.2, 2.2]) {
        const post = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.22, 0.26, 4.1, 8), 0xc83e2b, {}, 1.04);
        post.position.set(sx, 2.05, 0);
        arch.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.58, 0.5), redMat);
      beam.position.set(0, 4.1, 0);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.16, 0.58), goldMat);
      trim.position.set(0, 4.44, 0);
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 96;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = '#fff5ea';
      sctx.fillRect(0, 0, 256, 96);
      sctx.strokeStyle = '#c83e2b';
      sctx.lineWidth = 6;
      sctx.strokeRect(4, 4, 248, 88);
      sctx.fillStyle = '#991b1b';
      sctx.font = 'bold 30px sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText('隅田川 · 浅草道', 128, 46);
      sctx.fillStyle = '#0369a1';
      sctx.font = 'bold 19px sans-serif';
      sctx.fillText('ASAKUSA ROAD →', 128, 76);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(3.9, 1.35),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      signBoard.position.set(0, 3.65, -0.34);
      arch.add(beam, trim, signBoard);
      group.add(arch);
      colliders.push({ x: ASAKUSA_ROAD_GATE.x - 2.2, z: ASAKUSA_ROAD_GATE.z + 1.8, r: 0.65 });
      colliders.push({ x: ASAKUSA_ROAD_GATE.x + 2.2, z: ASAKUSA_ROAD_GATE.z + 1.8, r: 0.65 });
    }
    const pRoadAsakusa = {
      id: 'enter_road_asakusa', x: ASAKUSA_ROAD_GATE.x, z: ASAKUSA_ROAD_GATE.z, r: 4.2,
      jpLabel: '浅草道', subLabel: '아사쿠사 강변길',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('map')}</span><span class="nb-name">隅田川遊歩道 (아사쿠사 가는 길)</span><span class="nb-title">강변 산책로 · 도보 이동</span>`)
    };
    pRoadAsakusa.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pRoadAsakusa });
      }
    });
    portals.push(pRoadAsakusa);

    // Cycle 318: West Old Kaido Highway Gate -> Kyoto / Osaka / Okinawa Port (-50, +8)
    makePad(KAIDO_ROAD_GATE.x, KAIDO_ROAD_GATE.z, 0x7c5a3c, 2.6);
    {
      const arch = new THREE.Group();
      arch.position.set(KAIDO_ROAD_GATE.x - 1.8, 0, KAIDO_ROAD_GATE.z);
      const woodMat = Toon.toonMat(0x5c3d28);
      const mossMat = Toon.toonMat(0x4a7c59);
      for (const sz of [-2.4, 2.4]) {
        const post = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.24, 0.28, 4.3, 8), 0x5c3d28, {}, 1.04);
        post.position.set(0, 2.15, sz);
        arch.add(post);
      }
      const beam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 5.8), woodMat);
      beam.position.set(0, 4.25, 0);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 6.2), mossMat);
      roof.position.set(0, 4.65, 0);
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 256;
      signCanvas.height = 96;
      const sctx = signCanvas.getContext('2d');
      sctx.fillStyle = '#f8f0df';
      sctx.fillRect(0, 0, 256, 96);
      sctx.strokeStyle = '#6b4c35';
      sctx.lineWidth = 6;
      sctx.strokeRect(4, 4, 248, 88);
      sctx.fillStyle = '#3f2a1d';
      sctx.font = 'bold 30px sans-serif';
      sctx.textAlign = 'center';
      sctx.fillText('旧街道 · 京都大阪', 128, 46);
      sctx.fillStyle = '#2d6a4f';
      sctx.font = 'bold 18px sans-serif';
      sctx.fillText('← KYOTO · OSAKA · PORT', 128, 76);
      const signTex = new THREE.CanvasTexture(signCanvas);
      signTex.colorSpace = THREE.SRGBColorSpace;
      const signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(4.2, 1.45),
        new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
      );
      signBoard.position.set(0.34, 3.7, 0);
      signBoard.rotation.y = Math.PI / 2;
      arch.add(beam, roof, signBoard);
      group.add(arch);
      colliders.push({ x: KAIDO_ROAD_GATE.x - 1.8, z: KAIDO_ROAD_GATE.z - 2.4, r: 0.7 });
      colliders.push({ x: KAIDO_ROAD_GATE.x - 1.8, z: KAIDO_ROAD_GATE.z + 2.4, r: 0.7 });
    }
    const pRoadKaido = {
      id: 'enter_road_kaido', x: KAIDO_ROAD_GATE.x, z: KAIDO_ROAD_GATE.z, r: 4.2,
      jpLabel: '旧街道', subLabel: '교토·오사카 옛 가도',
      labelEl: makeLabel('world-marker interactive-marker shop-door-badge', `<span class="nb-ico">${ico('compass')}</span><span class="nb-name">東海道・旧街道 (교토·오사카·항구 길)</span><span class="nb-title">옛 가도 · 도보 이동</span>`)
    };
    pRoadKaido.labelEl.addEventListener('pointerdown', (e) => {
      e.stopPropagation(); e.preventDefault();
      if (window.KotobaGame && window.KotobaGame.triggerInteract) {
        window.KotobaGame.triggerInteract({ kind: 'outskirts_portal', portal: pRoadKaido });
      }
    });
    portals.push(pRoadKaido);

    // 9b. Cycle 13: landmark destinations (stamp rally). The visuals
    // already existed as decoration; now each is a place to go, with a
    // label, a small effect (handled in game.js) and a word to collect.
    const landmarkSpots = ((window.KotobaRpgData && window.KotobaRpgData.STAMP_SPOTS) || [])
      .filter((sp) => sp.zone === 'outskirts');
    landmarks = landmarkSpots.map((spot) => {
      const done = window.KotobaRpg && window.KotobaRpg.isStamped && window.KotobaRpg.isStamped(spot.id);
      const lm = {
        spot, x: spot.x, z: spot.z, r: 4.6,
        jpLabel: '写真', subLabel: `${spot.nameJa} 도장 찍기`,
        labelEl: makeLabel('world-marker interactive-marker shop-door-badge',
          `<span class="nb-ico">${ico('pin')}</span><span class="nb-name">${spot.nameJa}${done ? ' ✓' : ''}</span><span class="nb-title">${spot.nameKo} · 명소 도장</span>`)
      };
      lm.labelEl.addEventListener('pointerdown', (e) => {
        e.stopPropagation(); e.preventDefault();
        if (window.KotobaGame && window.KotobaGame.triggerInteract) {
          window.KotobaGame.triggerInteract({ kind: 'stamp_spot', spot });
        }
      });
      // Soft ground ring so the destination reads from a distance.
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 1.85, 28),
        new THREE.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.75, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(spot.x, 0.09, spot.z);
      group.add(ring);
      lm.ring = ring;
      return lm;
    });

    // 10. 28 Biome-Placed Gathering Nodes (auto-magnetize when player walks near!)
    const nodeSpecs = [
      // Meadows & Stream Herbs (yakusou)
      { itemId: 'yakusou', x: -12, z: 35 },
      { itemId: 'yakusou', x: 12, z: 30 },
      { itemId: 'yakusou', x: 18, z: 14 },
      { itemId: 'yakusou', x: 40, z: 18 },
      { itemId: 'yakusou', x: -14, z: 4 },
      // Fallen Logs & NW Mossy Ruins Mushrooms (kinoko)
      { itemId: 'kinoko', x: -18, z: 19 },
      { itemId: 'kinoko', x: -28, z: -26 },
      { itemId: 'kinoko', x: -38, z: -36 },
      { itemId: 'kinoko', x: -18, z: -38 },
      { itemId: 'kinoko', x: 16, z: -5 },
      // Sacred Tree & NE Sakura Pavilion Blossoms (sakura_ha)
      { itemId: 'sakura_ha', x: 9, z: 3 },
      { itemId: 'sakura_ha', x: -9, z: 15 },
      { itemId: 'sakura_ha', x: 32, z: -26 },
      { itemId: 'sakura_ha', x: 32, z: -34 },
      // West Bamboo Grove Shoots (take)
      { itemId: 'take', x: -26, z: 12 },
      { itemId: 'take', x: -34, z: 4 },
      { itemId: 'take', x: -36, z: -8 },
      { itemId: 'take', x: -24, z: -12 },
      // Cycle 2: acorns under oaks, maple leaves, strawberries, chestnuts, honey
      { itemId: 'donguri', x: -35, z: 23 },
      { itemId: 'donguri', x: 17, z: -9 },
      { itemId: 'momiji', x: -11, z: 25 },
      { itemId: 'momiji', x: -41, z: -25 },
      { itemId: 'ichigo', x: -18, z: 42 },
      { itemId: 'ichigo', x: 39, z: 24 },
      { itemId: 'kuri', x: -30, z: 36 },
      { itemId: 'kuri', x: 47, z: 21 },
      { itemId: 'hachimitsu', x: -12, z: -2 },
      { itemId: 'hachimitsu', x: 18, z: -20 }
    ];
    nodes = nodeSpecs.map((spec, idx) => {
      const it = RpgData.ITEMS[spec.itemId];
      const vis = buildGatheringNodeVisual(spec.itemId);
      vis.holder.position.set(spec.x, 0, spec.z);
      group.add(vis.holder);
      const labelEl = makeLabel(
        'world-marker npc-bubble',
        `<span class="nb-name">${it.nameJa}</span><span class="nb-title">${it.reading} · ${it.nameKo}</span>`
      );
      return {
        id: 'node_' + idx,
        ...spec,
        homeX: spec.x,
        homeZ: spec.z,
        curX: spec.x,
        curY: 0,
        curZ: spec.z,
        pulling: false,
        pullSpeed: 0,
        item: it,
        mesh: vis.holder,
        ring: vis.ring,
        itemBody: vis.itemBody,
        labelEl,
        respawnTimer: 0
      };
    });

    // Cycle 8 rare event: one golden gathering node per visit (30%),
    // sparkles with a tall beacon, yields x3.
    if (Math.random() < 0.3 && nodes.length) {
      const gn = nodes[Math.floor(Math.random() * nodes.length)];
      gn.golden = true;
      gn.labelEl.innerHTML = `<span class="nb-name">★金${gn.item.nameJa}</span><span class="nb-title">황금 채집 ×3!</span>`;
      if (gn.ring) { gn.ring.material = gn.ring.material.clone(); gn.ring.material.color.setHex(0xffe45e); gn.ring.scale.setScalar(1.9); }
    }
    // Quest beacon: light pillar over the nearest highlighted node.
    questBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.9, 26, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false })
    );
    questBeacon.position.y = 13;
    questBeacon.visible = false;
    group.add(questBeacon);

    // 11. 19 Zone-Distributed Field Monsters (comfortable spacing & leash!)
    const mobSpecs = [
      // South-Central Meadows
      { mobId: 'slime', x: -12, z: 24 },
      { mobId: 'slime', x: 14, z: 22 },
      { mobId: 'slime', x: 41, z: 17 },
      // West Bamboo Grove
      { mobId: 'tanuki', x: -31, z: 8 },
      { mobId: 'tanuki', x: -34, z: -10 },
      // East Stream & Bridge Glade
      { mobId: 'tanuki', x: 36, z: -16 },
      { mobId: 'bat', x: 16, z: -16 },
      // NW Ruins & NE Sakura Knoll
      { mobId: 'bat', x: -34, z: -24 },
      { mobId: 'bat', x: 28, z: -30 },
      // Deep North Approach Guardians
      { mobId: 'mushroom', x: -14, z: -36 },
      { mobId: 'mushroom', x: 14, z: -36 },
      // Cycle 2: kappa on the stream banks, karasu in the canopy, kodama in
      // the deep forest, bake_neko prowling the meadows
      { mobId: 'kappa', x: 26.5, z: 34 },
      { mobId: 'kappa', x: 26, z: -24 },
      { mobId: 'karasu', x: -20, z: 38 },
      { mobId: 'karasu', x: 29, z: -34 },
      { mobId: 'kodama', x: -24, z: -18 },
      { mobId: 'kodama', x: 15, z: -32 },
      { mobId: 'bake_neko', x: -16, z: 14 },
      { mobId: 'bake_neko', x: 43, z: 10 }
    ];
    mobs = mobSpecs.map((ms, idx) => spawnFieldMob(group, ms.mobId, ms.x, ms.z, idx));

    // Cycle 391: people + Polyfork dressing for the largest field.
    buildPolyforkOutskirtsProps(group);
    buildOutskirtsVisitors(group, grad);

    const sp = spawnFor(opts && opts.from);
    return { spawnPos: { x: sp.x, z: sp.z }, spawnYaw: sp.yaw };
  }

  function spawnFieldMob(group, mobId, hx, hz, idx) {
    // Cycle 44: clone before NG+ ATK scaling (shared defs must not
    // compound across re-entries, same guard as the dungeon).
    const ng = window.KotobaRpg && window.KotobaRpg.getEnemyScale
      ? window.KotobaRpg.getEnemyScale() : { hpMult: 1, atkMult: 1 };
    const baseDef = RpgData.MONSTERS[mobId];
    const def = Object.assign({}, baseDef, { atk: Math.round(baseDef.atk * ng.atkMult) });
    // Cycle 12: normal-mob HP x1.9 also in the outskirts (~3-hit TTK).
    const hpMult = (RpgData.BALANCE && RpgData.BALANCE.NORMAL_HP_MULT) || 1.9;
    const maxHp = Math.round(def.hp * hpMult * ng.hpMult);
    const mobRadius = def.radius || DEFAULT_MOB_RADIUS;
    const safeSpawn = findSafeSpawnPos(hx, hz, mobRadius, colliders);
    const sx = safeSpawn.x;
    const sz = safeSpawn.z;
    const vis = makeMobVisual(def);
    vis.group.position.set(sx, 0, sz);
    group.add(vis.group);
    const weakEl = window.KotobaData.elements.find((e) => e.id === def.weak) || window.KotobaData.elements[0];
    const labelEl = makeLabel(
      'world-marker npc-bubble anime',
      `<span class="nb-name">${def.nameJa}</span><span class="nb-title">弱:${weakEl.kanji} · HP ${maxHp}</span>`
    );
    return {
      id: 'fmob_' + idx,
      mobId,
      def,
      weakEl,
      homeX: sx,
      homeZ: sz,
      x: sx,
      z: sz,
      hp: maxHp,
      maxHp,
      alive: true,
      respawnTimer: 0,
      atkCd: 1.5 + Math.random(),
      stunTimer: 0,
      hitFlash: 0,
      breakGauge: 0,
      kbVx: 0, kbVz: 0,
      dyingTimer: 0,
      chargeTimer: 0,
      aiState: 'chase',
      aiTimer: 1.4 + Math.random() * 1.6,
      dashVx: 0, dashVz: 0,
      targetX: sx, targetZ: sz,
      healCd: 2.4,
      airY: null,
      phase: Math.random() * Math.PI * 2,
      vis,
      labelEl
    };
  }

  function isInsideCollider(x, z, c, entityRadius) {
    const r = Math.max(0, Number(entityRadius) || 0);
    if (c.kind === 'ellipse') {
      const ex = (c.rx || 0) + r;
      const ez = (c.rz || 0) + r;
      if (ex <= 0 || ez <= 0) return false;
      const u = (x - c.x) / ex;
      const v = (z - c.z) / ez;
      return (u * u + v * v) < 1;
    }
    const er = (c.r || 0) + r;
    const dx = x - c.x;
    const dz = z - c.z;
    return (dx * dx + dz * dz) < (er * er);
  }

  function isPointBlocked(x, z, entityRadius, colliderList) {
    const r = Math.max(0, Number(entityRadius) || 0);
    if (!Number.isFinite(x) || !Number.isFinite(z)) return true;
    if (Math.abs(x) > PLAY_BOUND || Math.abs(z) > PLAY_BOUND) return true;
    if (!isOnBridge(x, z) && Math.abs(x - streamCenterX(z)) < 3.4 + r) return true;
    const list = colliderList || colliders;
    for (const c of list) {
      if (isInsideCollider(x, z, c, r)) return true;
    }
    return false;
  }

  function resolveOutskirtsCollision(nx, nz, entityRadius, colliderList) {
    const r = entityRadius == null ? PLAYER_RADIUS : Math.max(0, Number(entityRadius) || 0);
    const list = colliderList || colliders;
    let x = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, nx));
    let z = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, nz));

    for (let pass = 0; pass < 4; pass++) {
      let pushed = false;

      // Stream banks keep entities on dry land except across the two arched wooden bridges!
      if (!isOnBridge(x, z)) {
        const sx = streamCenterX(z);
        const dxS = x - sx;
        const minStream = 3.4 + r;
        if (Math.abs(dxS) < minStream) {
          x = sx + (dxS >= 0 ? minStream : -minStream);
          pushed = true;
        }
      }

      for (const c of list) {
        if (c.kind === 'ellipse') {
          const ex = (c.rx || 0) + r;
          const ez = (c.rz || 0) + r;
          if (ex <= 0 || ez <= 0) continue;
          const u = (x - c.x) / ex;
          const v = (z - c.z) / ez;
          const n2 = u * u + v * v;
          if (n2 < 1) {
            if (n2 < 1e-8) {
              // Exact center: push toward map interior so it stays in bounds.
              const ix = -c.x;
              const iz = -c.z;
              const id = Math.hypot(ix, iz) || 1;
              x = c.x + (ix / id) * (ex + 1e-3);
              z = c.z + (iz / id) * (ez + 1e-3);
            } else {
              const n = Math.sqrt(n2);
              x = c.x + (u / n) * (ex + 1e-3);
              z = c.z + (v / n) * (ez + 1e-3);
            }
            pushed = true;
          }
        } else {
          const er = (c.r || 0) + r;
          const dx = x - c.x;
          const dz = z - c.z;
          const d = Math.hypot(dx, dz);
          if (d < er) {
            if (d < 1e-4) {
              const ix = -c.x;
              const iz = -c.z;
              const id = Math.hypot(ix, iz) || 1;
              x = c.x + (ix / id) * (er + 1e-3);
              z = c.z + (iz / id) * (er + 1e-3);
            } else {
              x = c.x + (dx / d) * (er + 1e-3);
              z = c.z + (dz / d) * (er + 1e-3);
            }
            pushed = true;
          }
        }
      }

      const cx = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, x));
      const cz = Math.max(-PLAY_BOUND, Math.min(PLAY_BOUND, z));
      if (cx !== x || cz !== z) { x = cx; z = cz; pushed = true; }
      if (!pushed) break;
    }
    return { x, z };
  }

  function moveEntityWithCollision(fromX, fromZ, toX, toZ, entityRadius, colliderList) {
    const r = entityRadius == null ? PLAYER_RADIUS : Math.max(0, Number(entityRadius) || 0);
    const list = colliderList || colliders;
    const dx = toX - fromX;
    const dz = toZ - fromZ;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.75) {
      return resolveOutskirtsCollision(toX, toZ, r, list);
    }
    const steps = Math.min(24, Math.ceil(dist / 0.75));
    const stepX = dx / steps;
    const stepZ = dz / steps;
    let curX = fromX;
    let curZ = fromZ;
    for (let i = 0; i < steps; i++) {
      const next = resolveOutskirtsCollision(curX + stepX, curZ + stepZ, r, list);
      curX = next.x;
      curZ = next.z;
    }
    return { x: curX, z: curZ };
  }

  function findSafeSpawnPos(hx, hz, entityRadius, colliderList, rng) {
    const r = entityRadius == null ? DEFAULT_MOB_RADIUS : Math.max(0, Number(entityRadius) || 0);
    const list = colliderList || colliders;
    const checkR = r + SPAWN_CLEARANCE;
    if (!isPointBlocked(hx, hz, checkR, list)) {
      return { x: hx, z: hz, resampled: false };
    }
    const baseAngle = typeof rng === 'function' ? rng() * Math.PI * 2 : Math.atan2(-hz, -hx);
    for (let ring = 1.5; ring <= 21; ring += 1.5) {
      for (let i = 0; i < 16; i++) {
        const ang = baseAngle + (i / 16) * Math.PI * 2;
        const cx = hx + Math.cos(ang) * ring;
        const cz = hz + Math.sin(ang) * ring;
        if (!isPointBlocked(cx, cz, checkR, list)) {
          return { x: cx, z: cz, resampled: true };
        }
      }
    }
    const resolved = resolveOutskirtsCollision(hx, hz, checkR, list);
    return { x: resolved.x, z: resolved.z, resampled: true };
  }

  function resolveCollision(nx, nz, radius, prev) {
    const r = radius == null ? PLAYER_RADIUS : radius;
    if (prev && Number.isFinite(prev.x) && Number.isFinite(prev.z)) {
      return moveEntityWithCollision(prev.x, prev.z, nx, nz, r, colliders);
    }
    return resolveOutskirtsCollision(nx, nz, r, colliders);
  }

  function makeOrbVisual(isItem) {
    const g = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.OctahedronGeometry(isItem ? 0.30 : 0.22, 0),
      new THREE.MeshBasicMaterial({ color: isItem ? 0x8fc79b : 0xe9b44c })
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

  function spawnLootOrb(group, x, z, yen, itemId) {
    // Split ¥ coins and item gem into separate bouncy magnetic orbs for super satisfying vacuum pickup!
    const orbsToMake = [];
    if (yen > 0) {
      const coinCount = yen >= 500 ? 2 : 1;
      const perCoin = Math.round(yen / coinCount);
      for (let c = 0; c < coinCount; c++) orbsToMake.push({ yen: perCoin, itemId: null });
    }
    if (itemId) {
      orbsToMake.push({ yen: 0, itemId });
    }
    orbsToMake.forEach((spec, idx) => {
      const vis = makeOrbVisual(!!spec.itemId);
      const ang = Math.random() * Math.PI * 2 + idx * 2.1;
      const popSpd = 2.4 + Math.random() * 1.8;
      vis.group.position.set(x, 0.55, z);
      group.add(vis.group);
      lootOrbs.push({
        mesh: vis.group,
        core: vis.core,
        halo: vis.halo,
        x,
        y: 0.55,
        z,
        vx: Math.cos(ang) * popSpd,
        vy: 4.8 + Math.random() * 1.6,
        vz: Math.sin(ang) * popSpd,
        age: 0,
        pulling: false,
        pullSpeed: 0,
        yen: spec.yen || 0,
        itemId: spec.itemId || null,
        life: 28
      });
    });
  }

  function playerAttack(group, origin, forward, range, baseDmg, elemId, critChance, callbacks, opts) {
    const atkOpts = opts || {};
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
      // Cycle 44: ougi is a true AoE (no facing, no weak/crit double
      // multiplication — baseDmg already is the unified ougi value).
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, dist);
      if (!atkOpts.aoe && dist > 1.5 && dot < 0.12) continue;

      hitCount++;
      const isWeak = !atkOpts.aoe && m.def.weak === elemId;
      const isCrit = !atkOpts.aoe && Math.random() < (critChance || 0.1);
      const dmg = Math.round(baseDmg * (isWeak ? 1.5 : 1.0) * (isCrit ? 1.45 : 1.0));
      m.hp = Math.max(0, m.hp - dmg);
      m.hitFlash = 0.12;
      // Break gauge instead of per-hit stun-lock (A-1).
      m.breakGauge = (m.breakGauge || 0) + (isWeak ? 45 : 15) + (atkOpts.finisher ? 25 : 0);
      let broke = false;
      if (m.breakGauge >= 100) {
        m.breakGauge = 0;
        m.stunTimer = Math.max(m.stunTimer, 0.95);
        broke = true;
      }
      const kbSpd = (isWeak ? 5.2 : 3.4) * (atkOpts.knockMult || 1);
      m.kbVx = (dx / Math.max(0.1, dist)) * kbSpd;
      m.kbVz = (dz / Math.max(0.1, dist)) * kbSpd;

      if (callbacks && callbacks.onHit) {
        const kind = broke ? 'break' : isWeak ? 'weak' : isCrit ? 'crit' : 'normal';
        callbacks.onHit(m.x, m.z, dmg, kind, broke ? `BREAK! ${dmg}` : isWeak ? `弱点! ${dmg}` : String(dmg));
      }

      if (m.hp <= 0) {
        m.alive = false;
        m.respawnTimer = 22;
        m.dyingTimer = 0.35;
        m.labelEl.style.display = 'none';
        if (window.KotobaFx) {
          window.KotobaFx.burst(m.x, 1.0, m.z, 0xff8fab, 20, 5.2);
          window.KotobaFx.ring(m.x, 0.4, m.z, 0xe9b44c, 3.6);
        }
        const farmMult = Rpg && Rpg.noteOutskirtsFarm ? Rpg.noteOutskirtsFarm('mob', m.mobId) : 1;
        const yenDrop = Math.round(m.def.yen * stats.yenMult * ((RpgData.BALANCE && RpgData.BALANCE.MOB_YEN_MULT) || 0.4) * farmMult);
        const dropped = Math.random() < Math.min(0.95, m.def.dropChance * stats.dropMult * farmMult) ? m.def.dropId : null;
        spawnLootOrb(group, m.x, m.z, yenDrop, dropped);
        if (Rpg) Rpg.recordKill(m.mobId);
        if (callbacks && callbacks.onKill) callbacks.onKill(m.def, yenDrop, farmMult);
      } else {
        m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
      }
    }
    return { hitCount };
  }

  function gatherNode(node, callbacks) {
    if (!node || node.respawnTimer > 0) return false;
    node.respawnTimer = 28;
    node.pulling = false;
    node.pullSpeed = 0;
    node.curX = node.homeX;
    node.curY = 0;
    node.curZ = node.homeZ;
    node.mesh.position.set(node.homeX, 0, node.homeZ);
    node.mesh.scale.setScalar(1);
    node.mesh.visible = false;
    if (node.ring) node.ring.visible = true;
    node.labelEl.style.display = 'none';
    const wasGolden = !!node.golden; node.golden = false;
    // Cycle 42: repeat gathers of the same item decay (golden x3
    // only while in the full-reward allowance); quest count stays.
    const gatherMult = window.KotobaRpg && window.KotobaRpg.noteOutskirtsFarm
      ? window.KotobaRpg.noteOutskirtsFarm('node', node.itemId) : 1;
    // Cycle 620: exhausted quota pays no item at all (recordGather
    // treats qty 0 as 1, so skip it entirely).
    const gatherQty = gatherMult === 0 ? 0
      : wasGolden && gatherMult >= 1 ? 3 : 1;
    if (gatherQty > 0 && window.KotobaRpg) window.KotobaRpg.recordGather(node.itemId, gatherQty);
    if (gatherQty > 0 && window.KotobaSound) {
      // Cycle 419: golden nodes get the dedicated sparkle/applause
      // sound from game.js instead of the plain gather blip.
      if (!wasGolden) window.KotobaSound.reward();
      if (window.KotobaSound.playItemVoice) window.KotobaSound.playItemVoice(node.itemId, 'pickup', node.item.reading || node.item.nameJa);
      else window.KotobaSound.speakJP(node.item.reading || node.item.nameJa, null, 3);
    }
    if (callbacks && callbacks.onGather) callbacks.onGather(node.item, node.homeX, node.homeZ, gatherQty, wasGolden);
    return true;
  }

  function drawMinimap(ctx, w, h, player, camYaw) {
    if (!active) return;
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, w / 2 - 2, 0, Math.PI * 2);
    ctx.clip();

    if (minimapCanvas) {
      ctx.drawImage(minimapCanvas, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#79c572';
      ctx.fillRect(0, 0, w, h);
    }

    const span = WORLD_HALF * 2;
    const toM = (v) => ((v + WORLD_HALF) / span) * w;

    // Portals (Dungeon cyan, Camp green, Harajuku pastel pink, Shibuya gold)
    for (const p of portals) {
      ctx.fillStyle = p.id === 'enter_dungeon' ? '#5b9db8'
        : p.id === 'outskirts_camp' ? '#6fae7c'
        : p.id === 'enter_harajuku' ? '#ff8fab'
        : '#ffd166';
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(toM(p.x), toM(p.z), 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Active gathering nodes (tiny gold dots; quest targets magenta,
    // golden node bright star-yellow — cycle 8)
    for (const n of nodes) {
      if (n.respawnTimer > 0) continue;
      const hl = questHighlightIds.has(n.itemId);
      ctx.fillStyle = hl ? '#d96c75' : n.golden ? '#ffe45e' : '#fde047';
      ctx.beginPath();
      ctx.arc(toM(n.curX), toM(n.curZ), hl || n.golden ? 3.6 : 2.1, 0, Math.PI * 2);
      ctx.fill();
      if (hl) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }
    }

    // Alive monsters (tiny coral dots)
    ctx.fillStyle = '#fb7185';
    for (const m of mobs) {
      if (!m.alive) continue;
      ctx.beginPath();
      ctx.arc(toM(m.x), toM(m.z), 2.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Cycle 13 landmark stamps (pink = unvisited, dim = collected)
    for (const lm of landmarks) {
      const done = window.KotobaRpg && window.KotobaRpg.isStamped && window.KotobaRpg.isStamped(lm.spot.id);
      ctx.fillStyle = done ? 'rgba(255,209,102,0.45)' : '#ff5c8a';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(toM(lm.x), toM(lm.z), 3.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Cycle 391 visitors (soft blue dots)
    ctx.fillStyle = '#7dd3fc';
    for (const v of visitors) {
      ctx.beginPath();
      ctx.arc(toM(v.x), toM(v.z), 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player arrow
    const px = toM(player.x);
    const pz = toM(player.z);
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-camYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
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
    ctx.restore();
  }

  function update(dt, time, player, petPos, projectToScreen, callbacks) {
    if (!active) return { nearest: null };

    // Animate campfire flames & drifting sakura petals
    for (let i = 0; i < flameMeshes.length; i++) {
      const f = flameMeshes[i];
      const sc = 0.88 + Math.sin(time * 13 + i * 2.4) * 0.16;
      f.scale.set(sc, 0.9 + Math.cos(time * 16 + i) * 0.18, sc);
    }
    if (ambientPoints) {
      const arr = ambientPoints.geometry.attributes.position.array;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += (Math.sin(time * 0.9 + i) * 0.4 + 0.45) * dt;
        arr[i + 1] -= 0.48 * dt;
        arr[i + 2] += Math.cos(time * 0.7 + i) * 0.35 * dt;
        if (arr[i + 1] < 0.4) {
          arr[i + 1] = 12 + Math.random() * 4;
          arr[i] = player.x + (Math.random() - 0.5) * 90;
          arr[i + 2] = player.z + (Math.random() - 0.5) * 90;
        }
      }
      ambientPoints.geometry.attributes.position.needsUpdate = true;
    }

    updateOutskirtsVisitors(dt, time, player, projectToScreen);

    let nearest = null;
    let bestD = 4.5;

    // Cycle 8: quest-highlight pulse + beacon on nearest target node.
    let beaconNode = null, beaconD = 1e9;
    for (const n of nodes) {
      const hl = questHighlightIds.has(n.itemId) && n.respawnTimer <= 0;
      n.questHl = hl;
      if (hl && n.ring) {
        const pulse = 1.5 + Math.sin(time * 5) * 0.45;
        n.ring.scale.setScalar(pulse);
        n.ring.material.opacity = 0.95;
        const bd = Math.hypot(player.x - n.homeX, player.z - n.homeZ);
        if (bd < beaconD) { beaconD = bd; beaconNode = n; }
      } else if (n.ring && !n.golden) {
        n.ring.scale.setScalar(1);
      }
    }
    if (questBeacon) {
      questBeacon.visible = !!beaconNode;
      if (beaconNode) {
        questBeacon.position.x = beaconNode.homeX;
        questBeacon.position.z = beaconNode.homeZ;
        questBeacon.material.opacity = 0.26 + Math.sin(time * 4) * 0.1;
      }
    }

    // 1. Portals
    for (const p of portals) {
      const d = Math.hypot(player.x - p.x, player.z - p.z);
      const sp = projectToScreen(new THREE.Vector3(p.x, 2.2, p.z));
      if (sp.visible && d < 38) {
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

    // 1b. Cycle 13 landmark destinations
    for (const lm of landmarks) {
      const d = Math.hypot(player.x - lm.x, player.z - lm.z);
      const sp = projectToScreen(new THREE.Vector3(lm.x, 2.6, lm.z));
      if (sp.visible && d < 46) {
        lm.labelEl.style.display = 'flex';
        lm.labelEl.style.left = sp.x + 'px';
        lm.labelEl.style.top = sp.y + 'px';
      } else {
        lm.labelEl.style.display = 'none';
      }
      if (lm.ring) {
        const pulse = 1 + Math.sin(time * 3.2) * 0.12;
        lm.ring.scale.setScalar(pulse);
      }
      if (d < lm.r && d < bestD) {
        bestD = d;
        nearest = { kind: 'stamp_spot', spot: lm.spot, jpLabel: lm.jpLabel, subLabel: lm.subLabel };
      }
    }

    // 2. Gathering Nodes — Auto-Magnetize smoothly into Player when nearby!
    const GATHER_MAGNET_RADIUS = 5.4;
    for (const n of nodes) {
      if (n.respawnTimer > 0) {
        n.respawnTimer -= dt;
        if (n.respawnTimer <= 0) {
          n.respawnTimer = 0;
          n.curX = n.homeX;
          n.curY = 0;
          n.curZ = n.homeZ;
          n.pulling = false;
          n.pullSpeed = 0;
          n.mesh.position.set(n.homeX, 0, n.homeZ);
          n.mesh.scale.setScalar(1);
          if (n.ring) n.ring.visible = true;
          n.mesh.visible = true;
        }
        continue;
      }

      const dp = Math.hypot(player.x - n.curX, player.z - n.curZ);
      const dDog = petPos ? Math.hypot(petPos.x - n.curX, petPos.z - n.curZ) : 99;
      const minD = Math.min(dp, dDog);

      if (!n.pulling && minD < GATHER_MAGNET_RADIUS) {
        n.pulling = true;
        n.pullSpeed = 7.5;
        if (n.ring) n.ring.visible = false;
      }

      if (n.pulling) {
        // Magnetic homing acceleration directly into player!
        const tx = player.x;
        const tz = player.z;
        const dx = tx - n.curX;
        const dz = tz - n.curZ;
        const dist = Math.hypot(dx, dz);
        n.pullSpeed = Math.min(28, n.pullSpeed + dt * 36);
        const step = Math.min(dist, n.pullSpeed * dt);
        if (dist > 0.001) {
          n.curX += (dx / dist) * step;
          n.curZ += (dz / dist) * step;
        }
        n.curY = Math.min(1.1, n.curY + dt * 3.8);
        n.mesh.position.set(n.curX, n.curY, n.curZ);
        n.mesh.rotation.y += dt * 9.0;
        const shrink = Math.max(0.35, Math.min(1.0, dist / 2.6));
        n.mesh.scale.setScalar(shrink);

        if (dist < 1.05) {
          gatherNode(n, callbacks);
          continue;
        }
      } else {
        n.mesh.rotation.y = Math.sin(time * 1.6 + n.homeX) * 0.2;
      }

      const sp = projectToScreen(new THREE.Vector3(n.curX, 1.4 + n.curY, n.curZ));
      if (sp.visible && dp < (n.questHl || n.golden ? 70 : 20) && !n.pulling) {
        n.labelEl.style.display = 'flex';
        n.labelEl.style.left = sp.x + 'px';
        n.labelEl.style.top = sp.y + 'px';
      } else {
        n.labelEl.style.display = 'none';
      }
      if (!n.pulling && dp < 2.8 && dp < bestD) {
        bestD = dp;
        nearest = { kind: 'gather_node', node: n, jpLabel: '採集', subLabel: `${n.item.nameJa} (${n.item.nameKo})` };
      }
    }

    // 3. Field Monsters (with home leash so they stay in their biome!)
    for (const m of mobs) {
      if (!m.alive) {
        if (m.dyingTimer > 0) {
          m.dyingTimer -= dt;
          const k = Math.max(0.001, m.dyingTimer / 0.35);
          m.vis.modelHolder.scale.setScalar((m.def.scale || 1) * k);
          m.vis.modelHolder.rotation.y += dt * 14;
          m.vis.group.position.set(m.x, -(1 - k) * 0.5, m.z);
          if (m.dyingTimer <= 0) m.vis.group.visible = false;
          continue;
        }
        m.respawnTimer -= dt;
        if (m.respawnTimer <= 0) {
          m.alive = true;
          m.hp = m.maxHp;
          m.breakGauge = 0;
          m.aiState = 'chase';
          m.airY = null;
          m.vis.modelHolder.scale.setScalar(m.def.scale || 1);
          m.vis.modelHolder.rotation.y = 0;
          m.vis.group.position.y = 0;
          const safeRespawn = findSafeSpawnPos(m.homeX, m.homeZ, m.def.radius || DEFAULT_MOB_RADIUS, colliders);
          m.x = safeRespawn.x;
          m.z = safeRespawn.z;
          m.vis.group.position.set(m.x, 0, m.z);
          m.vis.group.visible = true;
          m.labelEl.innerHTML = `<span class="nb-name">${m.def.nameJa}</span><span class="nb-title">弱:${m.weakEl.kanji} · HP ${m.hp}</span>`;
        }
        continue;
      }

      if (m.vis.flashMats) {
        if (m.hitFlash > 0) {
          m.hitFlash -= dt;
          const k = Math.max(0, m.hitFlash / 0.12);
          for (const f of m.vis.flashMats) { f.mat.emissive.setHex(0xffffff); f.mat.emissiveIntensity = k * 0.85; }
          if (m.hitFlash <= 0) for (const f of m.vis.flashMats) { f.mat.emissive.setHex(f.hex); f.mat.emissiveIntensity = f.inten; }
        }
      } else if (m.hitFlash > 0) m.hitFlash -= dt;
      const mobR = m.def.radius || DEFAULT_MOB_RADIUS;
      const moveMobTo = (nx, nz) => {
        const safe = moveEntityWithCollision(m.x, m.z, nx, nz, mobR, colliders);
        m.x = safe.x;
        m.z = safe.z;
      };
      if (Math.abs(m.kbVx) > 0.05 || Math.abs(m.kbVz) > 0.05) {
        moveMobTo(m.x + m.kbVx * dt, m.z + m.kbVz * dt);
        const decay = Math.exp(-7 * dt);
        m.kbVx *= decay; m.kbVz *= decay;
      }
      if (m.stunTimer > 0) {
        m.stunTimer -= dt;
        m.vis.modelHolder.rotation.z = Math.sin(time * 32) * 0.18;
      } else {
        m.vis.modelHolder.rotation.z = 0;
        const dx = player.x - m.x;
        const dz = player.z - m.z;
        const d = Math.max(0.001, Math.hypot(dx, dz));
        const ux = dx / d;
        const uz = dz / d;
        const homeDist = Math.hypot(m.x - m.homeX, m.z - m.homeZ);
        m.atkCd -= dt;
        m.aiTimer -= dt;
        if (m.healCd > 0) m.healCd -= dt;
        const beh = m.def.behavior;
        const aggro = d < 12.5 && homeDist < 22;
        const moveToward = (tx, tz, spd) => {
          const vx = tx - m.x;
          const vz = tz - m.z;
          const vd = Math.hypot(vx, vz);
          if (vd < 0.001) return;
          moveMobTo(m.x + (vx / vd) * spd * dt, m.z + (vz / vd) * spd * dt);
          m.vis.group.rotation.y = Math.atan2(vx, vz);
        };
        const contactHit = (range, mult) => {
          if (d < range && m.atkCd <= 0) {
            m.atkCd = 1.8;
            if (callbacks && callbacks.onPlayerDamage) {
              callbacks.onPlayerDamage(Math.round(m.def.atk * (mult || 1)), m.def.nameJa);
            }
          }
        };

        if (!aggro && m.aiState === 'chase') {
          // Wander around home (leash).
          m.airY = beh === 'dive_bomb' ? 1.6 + Math.sin(time * 4 + m.phase) * 0.2 : null;
          const tx = m.homeX + Math.cos(time * 0.65 + m.phase) * 3.0;
          const tz = m.homeZ + Math.sin(time * 0.55 + m.phase) * 3.0;
          moveMobTo(m.x + (tx - m.x) * Toon.rateDampFactor(1.4, dt), m.z + (tz - m.z) * Toon.rateDampFactor(1.4, dt));
          m.vis.group.rotation.y = Math.atan2(tx - m.x, tz - m.z);
          m.vis.teleMat.opacity = 0;
        } else if (beh === 'splash_dash' || beh === 'pounce' || beh === 'roll_charge') {
          // Wind-up telegraph -> locked dash/leap -> recover.
          if (m.aiState === 'dash') {
            moveMobTo(m.x + m.dashVx * dt, m.z + m.dashVz * dt);
            m.vis.group.rotation.y = Math.atan2(m.dashVx, m.dashVz);
            m.airY = beh === 'pounce' ? Math.sin(Math.max(0, m.aiTimer) / 0.42 * Math.PI) * 1.1 : 0.1;
            contactHit(1.6, beh === 'roll_charge' ? 1.2 : 1.0);
            if (m.aiTimer <= 0) { m.aiState = 'chase'; m.aiTimer = 1.7 + Math.random(); m.airY = null; }
          } else if (m.aiState === 'windup') {
            m.vis.group.rotation.y = Math.atan2(dx, dz);
            m.vis.teleMat.opacity = 0.55;
            m.vis.modelHolder.scale.y = (m.def.scale || 1) * 0.72;
            if (m.aiTimer <= 0) {
              m.vis.teleMat.opacity = 0;
              m.vis.modelHolder.scale.y = m.def.scale || 1;
              const spd = beh === 'pounce' ? 10.5 : beh === 'splash_dash' ? 9.0 : 8.2;
              m.dashVx = ux * spd;
              m.dashVz = uz * spd;
              m.aiState = 'dash';
              m.aiTimer = beh === 'roll_charge' ? 0.5 : 0.42;
            }
          } else {
            m.airY = null;
            if (d > 1.45) moveToward(player.x, player.z, m.def.speed);
            else contactHit(1.9, 1.0);
            if (aggro && m.aiTimer <= 0 && d > 2.0 && d < 6.0) {
              m.aiState = 'windup';
              m.aiTimer = beh === 'pounce' ? 0.55 : 0.42;
            }
          }
        } else if (beh === 'dive_bomb') {
          if (m.aiState === 'dive') {
            moveToward(m.targetX, m.targetZ, 11.5);
            m.airY = Math.max(0.15, (m.airY || 1.6) - dt * 4.2);
            if (Math.hypot(m.targetX - m.x, m.targetZ - m.z) < 0.55 || m.aiTimer <= 0) {
              if (d < 1.8 && callbacks && callbacks.onPlayerDamage) {
                callbacks.onPlayerDamage(Math.round(m.def.atk * 1.15), m.def.nameJa);
              }
              m.vis.teleMat.opacity = 0;
              m.aiState = 'climb';
              m.aiTimer = 0.8;
            }
          } else if (m.aiState === 'climb') {
            m.airY = Math.min(1.7, (m.airY || 0.2) + dt * 2.6);
            moveToward(player.x, player.z, m.def.speed * 0.7);
            if (m.aiTimer <= 0) { m.aiState = 'chase'; m.aiTimer = 1.6 + Math.random() * 1.2; }
          } else {
            m.airY = 1.55 + Math.sin(time * 4.2 + m.phase) * 0.22;
            const orbitA = Math.atan2(m.z - player.z, m.x - player.x) + dt * 0.85;
            const orbitR = d > 6.5 ? d - dt * 2.4 : Math.max(4.2, d);
            moveMobTo(player.x + Math.cos(orbitA) * orbitR, player.z + Math.sin(orbitA) * orbitR);
            m.vis.group.rotation.y = Math.atan2(dx, dz);
            m.vis.teleMat.opacity = m.aiTimer <= 0.45 ? 0.5 : 0;
            if (aggro && m.aiTimer <= 0) {
              m.targetX = player.x;
              m.targetZ = player.z;
              m.aiState = 'dive';
              m.aiTimer = 0.85;
            }
          }
        } else if (beh === 'healer') {
          // Flees the player, keeps mid range, heals wounded field allies.
          if (d < 4.6) moveToward(m.x - ux * 6, m.z - uz * 6, m.def.speed * 1.15);
          else if (d > 8) moveToward(player.x, player.z, m.def.speed);
          else m.vis.group.rotation.y = Math.atan2(dx, dz);
          if (m.healCd <= 0) {
            m.healCd = 3.4;
            let healedAny = false;
            for (const ally of mobs) {
              if (!ally.alive || ally === m || ally.hp >= ally.maxHp) continue;
              if (Math.hypot(ally.x - m.x, ally.z - m.z) > 7) continue;
              const amt = Math.max(6, Math.round(ally.maxHp * 0.12));
              ally.hp = Math.min(ally.maxHp, ally.hp + amt);
              ally.labelEl.innerHTML = `<span class="nb-name">${ally.def.nameJa}</span><span class="nb-title">弱:${ally.weakEl.kanji} · HP ${Math.ceil(ally.hp)}</span>`;
              healedAny = true;
              if (callbacks && callbacks.onHit) callbacks.onHit(ally.x, ally.z, amt, 'normal', `回復 +${amt}`);
            }
            m.vis.teleMat.color.setHex(healedAny ? 0x8fc79b : 0xd96c75);
            m.vis.teleMat.opacity = healedAny ? 0.55 : 0;
            if (healedAny) setTimeout(() => { if (m.vis) m.vis.teleMat.opacity = 0; }, 350);
          }
        } else {
          // hop / swoop / spore_aoe field basics
          if (d > 1.35) moveToward(player.x, player.z, m.def.speed);
          m.vis.teleMat.opacity = (d < 2.2 && m.atkCd > 0 && m.atkCd < 0.45) ? 0.55 : 0;
          contactHit(1.85, 1.0);
        }
      }


      const hopY = m.airY != null
        ? m.airY
        : (m.def.behavior === 'swoop' || m.def.behavior === 'dive_bomb')
          ? 0.35 + Math.sin(time * 5 + m.phase) * 0.18
          : Math.abs(Math.sin(time * 5.2 + m.phase)) * 0.16;
      m.vis.group.position.set(m.x, 0, m.z);
      m.vis.modelHolder.position.y = hopY;

      const sp = projectToScreen(new THREE.Vector3(m.x, 1.8, m.z));
      const d = Math.hypot(player.x - m.x, player.z - m.z);
      if (sp.visible && d < 24) {
        m.labelEl.style.display = 'flex';
        m.labelEl.style.left = sp.x + 'px';
        m.labelEl.style.top = sp.y + 'px';
      } else {
        m.labelEl.style.display = 'none';
      }
    }

    // 4. Magnetic Loot Orbs (bounce pop-out + wide 9.5m accelerating magnet pull into player or dog!)
    const MAGNET_RADIUS = 9.5;
    for (let i = lootOrbs.length - 1; i >= 0; i--) {
      const o = lootOrbs[i];
      o.life -= dt;
      o.age += dt;
      o.core.rotation.y += dt * (o.pulling ? 9.0 : 3.8);

      // Initial pop-out bounce physics
      if (!o.pulling && (o.y > 0.36 || o.vy > 0)) {
        o.vy -= 14.5 * dt;
        o.x += o.vx * dt;
        o.z += o.vz * dt;
        o.y += o.vy * dt;
        const orbFriction = Toon.decayFactor(0.92, dt);
        o.vx *= orbFriction;
        o.vz *= orbFriction;
        if (o.y <= 0.36) {
          o.y = 0.36;
          o.vy = Math.abs(o.vy) > 1.5 ? Math.abs(o.vy) * 0.32 : 0;
        }
      }

      const dp = Math.hypot(player.x - o.x, player.z - o.z);
      const dDog = petPos ? Math.hypot(petPos.x - o.x, petPos.z - o.z) : 99;
      const minD = Math.min(dp, dDog);

      if (o.age > 0.25 && minD < MAGNET_RADIUS) {
        o.pulling = true;
      }

      if (o.pulling) {
        const toDog = dDog < dp && petPos;
        const tx = toDog ? petPos.x : player.x;
        const tz = toDog ? petPos.z : player.z;
        const dx = tx - o.x;
        const dz = tz - o.z;
        const dist = Math.hypot(dx, dz);
        o.pullSpeed = Math.min(30, (o.pullSpeed || 8.5) + dt * 42);
        const step = Math.min(dist, o.pullSpeed * dt);
        if (dist > 0.001) {
          o.x += (dx / dist) * step;
          o.z += (dz / dist) * step;
        }
        o.y += (0.85 - o.y) * Toon.rateDampFactor(8, dt);
        const sc = Math.max(0.45, Math.min(1.15, dist / 2.2));
        o.mesh.scale.setScalar(sc);
        if (o.halo) o.halo.visible = false;
      } else {
        o.mesh.position.y = o.y + Math.sin(time * 5 + i) * 0.09;
      }
      o.mesh.position.set(o.x, o.pulling ? o.y : (o.y + Math.sin(time * 5 + i) * 0.09), o.z);

      if (dp < 1.15 || dDog < 1.15 || o.life <= 0) {
        if (o.life > 0 && callbacks && callbacks.onPickup) {
          callbacks.onPickup(o.yen, o.itemId, o.x, o.z);
        }
        if (o.mesh.parent) o.mesh.parent.remove(o.mesh);
        lootOrbs.splice(i, 1);
      }
    }

    return { nearest };
  }

  function findNearestMob(x, z, maxRange) {
    if (!active) return null;
    let best = null;
    let bestD = maxRange || 16;
    for (const m of mobs) {
      if (!m.alive) continue;
      const d = Math.hypot(m.x - x, m.z - z);
      if (d < bestD) { bestD = d; best = m; }
    }
    return best;
  }

  function applyPetDamage(group, targetMob, dmg, stunSec, callbacks) {
    if (!active || !targetMob || !targetMob.alive) return false;
    const Rpg = window.KotobaRpg;
    const stats = Rpg ? Rpg.getComputedStats() : { dropMult: 1, yenMult: 1 };
    const finalDmg = Math.max(4, Math.round(dmg || 14));
    targetMob.hp = Math.max(0, targetMob.hp - finalDmg);
    targetMob.hitFlash = 0.12;
    if (stunSec > 0) targetMob.stunTimer = Math.max(targetMob.stunTimer, stunSec);
    if (callbacks && callbacks.onHit) {
      callbacks.onHit(targetMob.x, targetMob.z, finalDmg, 'crit', `🐾 ${finalDmg}`);
    }
    if (targetMob.hp <= 0) {
      targetMob.alive = false;
      targetMob.respawnTimer = 22;
      targetMob.dyingTimer = 0.35;
      targetMob.labelEl.style.display = 'none';
      if (window.KotobaFx) window.KotobaFx.burst(targetMob.x, 1.0, targetMob.z, 0xe9b44c, 20, 5.2);
      const farmMult = Rpg && Rpg.noteOutskirtsFarm ? Rpg.noteOutskirtsFarm('mob', targetMob.mobId) : 1;
      const yenDrop = Math.round(targetMob.def.yen * stats.yenMult * ((RpgData.BALANCE && RpgData.BALANCE.MOB_YEN_MULT) || 0.4) * farmMult);
      const dropped = Math.random() < Math.min(0.95, targetMob.def.dropChance * stats.dropMult * farmMult) ? targetMob.def.dropId : null;
      spawnLootOrb(group, targetMob.x, targetMob.z, yenDrop, dropped);
      if (Rpg) Rpg.recordKill(targetMob.mobId);
      if (callbacks && callbacks.onKill) callbacks.onKill(targetMob.def, yenDrop, farmMult);
    } else {
      targetMob.labelEl.innerHTML = `<span class="nb-name">${targetMob.def.nameJa}</span><span class="nb-title">弱:${targetMob.weakEl.kanji} · HP ${targetMob.hp}</span>`;
    }
    return true;
  }

  function getMapOverview() {
    if (!active) return null;
    const spots = [];
    for (const p of portals) {
      const label = p.id === 'enter_dungeon' ? '지하 미궁 입구'
        : p.id === 'outskirts_camp' ? '모닥불 야영지'
        : p.id === 'enter_harajuku' ? '하라주쿠 입구'
        : p.id === 'enter_road_asakusa' ? '스미다강 산책로'
        : p.id === 'enter_road_kaido' ? '옛 가도 입구'
        : '시부야 복귀';
      const color = p.id === 'enter_dungeon' ? '#0ea5e9'
        : p.id === 'outskirts_camp' ? '#16a34a'
        : p.id === 'enter_harajuku' ? '#ec4899'
        : '#f59e0b';
      spots.push({
        x: p.x, z: p.z, label,
        kind: p.id === 'enter_dungeon' ? 'dungeon' : 'portal',
        color
      });
    }
    for (const lm of landmarks) {
      const done = !!(window.KotobaRpg && window.KotobaRpg.isStamped && window.KotobaRpg.isStamped(lm.spot.id));
      spots.push({
        x: lm.x, z: lm.z,
        label: lm.spot.nameKo || lm.spot.nameJa,
        kind: 'stamp',
        color: done ? '#10b981' : '#f43f5e',
        done
      });
    }
    return {
      titleKo: '요요기 공원 숲길 지도',
      subtitleKo: '채집 · 야생 몬스터 · 지하 미궁 · 인근 마을 연결',
      bounds: { halfX: WORLD_HALF, halfZ: WORLD_HALF },
      baseCanvas: minimapCanvas,
      bgColor: '#79c572',
      rects: [],
      landmarks: spots,
      npcs: [],
      dots: [
        ...nodes.filter((n) => n.respawnTimer <= 0).map((n) => ({
          x: n.curX, z: n.curZ,
          color: questHighlightIds.has(n.itemId) ? '#e11d48' : (n.golden ? '#facc15' : '#fde047'),
          r: questHighlightIds.has(n.itemId) || n.golden ? 4.5 : 3
        })),
        ...mobs.filter((m) => m.alive).map((m) => ({
          x: m.x, z: m.z, color: '#fb7185', r: 3.4
        })),
        ...visitors.map((v) => ({ x: v.x, z: v.z, color: '#38bdf8', r: 3 }))
      ],
      legend: [
        { label: '포털·관문', color: '#f59e0b' },
        { label: '던전 입구', color: '#0ea5e9' },
        { label: '명소 도장', color: '#f43f5e' },
        { label: '채집물', color: '#facc15' },
        { label: '몬스터', color: '#fb7185' },
        { label: '방문객', color: '#38bdf8' }
      ]
    };
  }

  window.ShibuyaOutskirts = {
    enter,
    clear,
    update,
    drawMinimap,
    getMapOverview,
    resolveCollision,
    makeHillCollider,
    isInsideCollider,
    isPointBlocked,
    resolveOutskirtsCollision,
    moveEntityWithCollision,
    findSafeSpawnPos,
    getHillocks: () => HILLOCKS.map(([x, z, rx, ry, rz, cliff]) => ({ x, z, rx, ry, rz, cliff })),
    getColliders: () => colliders.slice(),
    getMobs: () => mobs.map((m) => ({
      id: m.id,
      mobId: m.mobId,
      x: m.x,
      z: m.z,
      homeX: m.homeX,
      homeZ: m.homeZ,
      radius: m.def.radius || DEFAULT_MOB_RADIUS
    })),
    playerAttack,
    findNearestMob,
    applyPetDamage,
    gatherNode,
    setQuestHighlight: (itemIds) => { questHighlightIds = new Set(itemIds || []); },
    spawnLootOrb,
    refreshLandmarkLabels: () => {
      for (const lm of landmarks) {
        const done = window.KotobaRpg && window.KotobaRpg.isStamped && window.KotobaRpg.isStamped(lm.spot.id);
        lm.labelEl.innerHTML = `<span class="nb-ico">${window.KotobaIcon ? window.KotobaIcon('pin') : ''}</span><span class="nb-name">${lm.spot.nameJa}${done ? ' ✓' : ''}</span><span class="nb-title">${lm.spot.nameKo} · 명소 도장</span>`;
      }
    },
    isActive: () => active,
    spawnFor,
    DUNGEON_ENTRANCE,
    SHIBUYA_GATE,
    HARAJUKU_GATE,
    ASAKUSA_ROAD_GATE,
    KAIDO_ROAD_GATE,
    getBounds: () => ({ worldHalf: WORLD_HALF, playBound: PLAY_BOUND }),
    getVisitors: () => visitors.map((v) => ({
      id: v.id, x: v.x, z: v.z, yaw: v.yaw,
      route: v.route.map((pt) => pt.slice()), routeDist: v.routeDist,
      routeTotal: v.routeTotal, lineIdx: v.lineIdx
    })),
    getVisitorLines: () => VISITOR_LINES.map((line) => ({ ...line })),
    getPolyforkStats: () => ({ ...polyforkStats }),
    _visitorRoutePose: visitorRoutePose
  };
})();
