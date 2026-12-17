(function(){
// KOTOBA: SHIBUYA — 60fps Hybrid Canvas Visual & Physics VFX Engine
// Renders atmospheric Shibuya backdrops + real-time neon rain, AI drone beam,
// brushstroke kanji slashes, Aftershock-style 3D voxel destruction physics,
// boss speech-wave shockwaves, and live 3D isometric minimap.

class GameVisualEngine {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.mmCanvas = minimapCanvas;
    this.mmCtx = minimapCanvas ? minimapCanvas.getContext("2d") : null;

    this.width = 1280;
    this.height = 720;
    this.canvas.width = this.width;
    this.canvas.height = this.height;

    this.scene = 1;
    this.time = 0;
    this.slowMo = 1.0;
    this.shake = 0;
    this.flashAlpha = 0;
    this.flashColor = "#00f0ff";

    // Player exploration coords (normalized 0..1)
    this.playerX = 0.42;
    this.playerY = 0.72;
    this.keys = {};

    // Interactive particles & VFX pools
    this.rain = Array.from({ length: 85 }, () => ({
      x: Math.random() * 1280,
      y: Math.random() * 720,
      len: 14 + Math.random() * 22,
      speed: 9 + Math.random() * 7,
      alpha: 0.14 + Math.random() * 0.25
    }));
    this.particles = [];
    this.slashes = [];
    this.floatingTexts = [];
    this.voxels = [];
    this.initVoxelWall();

    // Load concept art backdrops
    this.backdrops = {};
    const map = {
      1: "../images/01_exploration_shibuya_3p.png",
      2: "../images/02_combat_kotodama_action_3p.png",
      3: "../images/03_purge_subway_1p_fps.png",
      4: "../images/04_dialogue_ramen_shop_ots.png",
      5: "../images/05_boss_conversation_parry.png",
      6: "../images/01_exploration_shibuya_3p.png"
    };
    Object.entries(map).forEach(([k, src]) => {
      const img = new Image();
      img.src = src;
      this.backdrops[k] = img;
    });

    this.minimapMode = 0; // 0: 3D, 1: 2D, 2: Compass
    this.signs = [];
    this.activeCoreKanji = "火";
    this.activeSlotColor = "#00f0ff";
  }

  initVoxelWall() {
    this.voxels = [];
    const cols = 6;
    const rows = 6;
    const startX = 530;
    const startY = 205;
    const size = 36;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this.voxels.push({
          x: startX + c * size,
          y: startY + r * size,
          size: size - 4,
          hp: 2,
          alive: true,
          vx: 0,
          vy: 0,
          rot: 0,
          vrot: 0,
          shattered: false,
          alpha: 1
        });
      }
    }
  }

  setScene(sceneId) {
    this.scene = sceneId;
    this.slowMo = 1.0;
    if (sceneId === 3 && this.voxels.every((v) => !v.alive)) {
      this.initVoxelWall();
    }
  }

  triggerSlash(kanji, color = "#00f0ff", isBreak = false) {
    this.slashes.push({
      x: 640 + (Math.random() - 0.5) * 140,
      y: 340 + (Math.random() - 0.5) * 90,
      angle: -0.55 + Math.random() * 1.1,
      life: 1.0,
      color,
      kanji
    });
    this.shake = isBreak ? 16 : 8;
    this.flashColor = color;
    this.flashAlpha = isBreak ? 0.42 : 0.2;
    if (isBreak) {
      this.slowMo = 0.25;
      setTimeout(() => { this.slowMo = 1.0; }, 520);
    }
    for (let i = 0; i < (isBreak ? 36 : 16); i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 3 + Math.random() * (isBreak ? 11 : 6);
      this.particles.push({
        x: 650,
        y: 340,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2,
        size: 4 + Math.random() * 7,
        color: i % 3 === 0 ? "#ffb800" : color,
        life: 1.0,
        char: i % 4 === 0 ? kanji : null
      });
    }
    this.floatingTexts.push({
      x: 650,
      y: 280,
      text: isBreak ? `${kanji} BREAK!!` : kanji,
      color: isBreak ? "#ffb800" : color,
      size: isBreak ? 54 : 34,
      life: 1.0
    });
  }

  triggerVoxelBlast(clickX, clickY, slotKanji, color = "#00f0ff") {
    this.shake = 11;
    this.flashColor = color;
    this.flashAlpha = 0.24;
    const kanaPool = ["あ", "い", "う", "え", "お", "か", "き", "の", "つ", "り", "開", "解"];
    let hitAny = false;

    this.voxels.forEach((v) => {
      if (!v.alive) return;
      const dx = v.x + v.size / 2 - clickX;
      const dy = v.y + v.size / 2 - clickY;
      const dist = Math.hypot(dx, dy);
      if (dist < 135) {
        hitAny = true;
        v.alive = false;
        v.shattered = true;
        const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.7;
        const force = 7 + Math.random() * 10;
        v.vx = Math.cos(ang) * force;
        v.vy = Math.sin(ang) * force - 5;
        v.vrot = (Math.random() - 0.5) * 0.25;
      }
    });

    for (let i = 0; i < 24; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 8;
      this.particles.push({
        x: clickX,
        y: clickY,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.5,
        size: 5 + Math.random() * 6,
        color: i % 2 === 0 ? color : "#ff2a55",
        life: 1.0,
        char: i % 3 === 0 ? kanaPool[Math.floor(Math.random() * kanaPool.length)] : null
      });
    }

    this.floatingTexts.push({
      x: clickX,
      y: clickY - 20,
      text: `${slotKanji} +4,800`,
      color,
      size: 28,
      life: 1.0
    });

    if (this.voxels.every((v) => !v.alive)) {
      setTimeout(() => this.initVoxelWall(), 900);
    }
    return hitAny;
  }

  triggerParryBurst(isPerfect) {
    this.shake = isPerfect ? 18 : 7;
    this.flashColor = isPerfect ? "#00f0ff" : "#ffb800";
    this.flashAlpha = isPerfect ? 0.45 : 0.2;
    this.floatingTexts.push({
      x: 520,
      y: 330,
      text: isPerfect ? "PERFECT PARRY!!" : "GUARD!",
      color: isPerfect ? "#00f0ff" : "#ffb800",
      size: isPerfect ? 52 : 34,
      life: 1.0
    });
    for (let i = 0; i < 32; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 10;
      this.particles.push({
        x: 500,
        y: 360,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 4 + Math.random() * 5,
        color: i % 2 === 0 ? "#00f0ff" : "#ffffff",
        life: 1.0,
        char: null
      });
    }
  }

  update(dt) {
    const step = dt * this.slowMo;
    this.time += step;

    // Exploration WASD movement
    if (this.scene === 1) {
      const speed = 0.22 * dt;
      if (this.keys["w"] || this.keys["arrowup"]) this.playerY = Math.max(0.55, this.playerY - speed);
      if (this.keys["s"] || this.keys["arrowdown"]) this.playerY = Math.min(0.86, this.playerY + speed);
      if (this.keys["a"] || this.keys["arrowleft"]) this.playerX = Math.max(0.22, this.playerX - speed);
      if (this.keys["d"] || this.keys["arrowright"]) this.playerX = Math.min(0.78, this.playerX + speed);
    }

    // Rain update
    for (const r of this.rain) {
      r.y += r.speed * this.slowMo;
      r.x -= 1.2 * this.slowMo;
      if (r.y > this.height) {
        r.y = -20;
        r.x = Math.random() * (this.width + 120);
      }
    }

    // Voxels physics
    for (const v of this.voxels) {
      if (v.shattered && v.alpha > 0) {
        v.x += v.vx * this.slowMo;
        v.y += v.vy * this.slowMo;
        v.vy += 0.45 * this.slowMo;
        v.rot += v.vrot * this.slowMo;
        v.alpha = Math.max(0, v.alpha - 0.022 * this.slowMo);
      }
    }

    // Particles
    this.particles = this.particles.filter((p) => {
      p.x += p.vx * this.slowMo;
      p.y += p.vy * this.slowMo;
      p.vy += 0.18 * this.slowMo;
      p.life -= 0.025 * this.slowMo;
      return p.life > 0;
    });

    // Slashes
    this.slashes = this.slashes.filter((s) => {
      s.life -= 0.045 * this.slowMo;
      return s.life > 0;
    });

    // Floating texts
    this.floatingTexts = this.floatingTexts.filter((t) => {
      t.y -= 1.3 * this.slowMo;
      t.life -= 0.024 * this.slowMo;
      return t.life > 0;
    });

    this.shake = Math.max(0, this.shake - 0.85);
    this.flashAlpha = Math.max(0, this.flashAlpha - 0.028);
  }

  drawBackdrop() {
    const ctx = this.ctx;
    const img = this.backdrops[this.scene];
    if (img && img.complete && img.naturalWidth > 0) {
      ctx.save();
      if (this.scene === 6) ctx.filter = "blur(7px) brightness(0.62)";
      ctx.drawImage(img, 0, 0, this.width, this.height);
      ctx.restore();
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, "#0b1430");
      grad.addColorStop(1, "#05070e");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // Subtle dark vignette for crisp HUD legibility
    const vig = ctx.createRadialGradient(640, 360, 260, 640, 360, 780);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(3,6,14,0.48)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, this.width, this.height);
  }

  drawExplorationOverlay() {
    const ctx = this.ctx;
    // Neon Rain
    ctx.strokeStyle = "rgba(180, 235, 255, 0.25)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const r of this.rain) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - 4, r.y + r.len);
    }
    ctx.stroke();

    // Interactive Sign Beacons
    for (const s of this.signs) {
      const sx = s.x * this.width;
      const sy = s.y * this.height;
      const pulse = 1 + Math.sin(this.time * 4.5) * 0.12;
      ctx.save();
      ctx.strokeStyle = s.decoded ? "#2ee59d" : "#00f0ff";
      ctx.fillStyle = s.decoded ? "rgba(46, 229, 157, 0.16)" : "rgba(0, 240, 255, 0.16)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(sx, sy, 28 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "800 18px 'Noto Sans JP', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(s.decoded ? s.kanji : "?", sx, sy);

      ctx.fillStyle = s.decoded ? "#2ee59d" : "#00f0ff";
      ctx.font = "700 11px sans-serif";
      ctx.fillText(s.decoded ? `${s.ruby} ✓` : "[클릭] AR 해독", sx, sy + 42);
      ctx.restore();
    }

    // Floating AI Drone scan tether
    const droneX = this.playerX * this.width + 95;
    const droneY = this.playerY * this.height - 175 + Math.sin(this.time * 3) * 8;
    ctx.save();
    ctx.fillStyle = "rgba(0, 240, 255, 0.25)";
    ctx.beginPath();
    ctx.arc(droneX, droneY, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(droneX, droneY, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPurgeVoxels() {
    const ctx = this.ctx;
    // Render active + shattering 3D-styled voxel glitch blocks over the subway seal
    for (const v of this.voxels) {
      if (!v.alive && v.alpha <= 0) continue;
      ctx.save();
      ctx.globalAlpha = v.alive ? 0.78 : v.alpha;
      ctx.translate(v.x + v.size / 2, v.y + v.size / 2);
      ctx.rotate(v.rot);
      ctx.fillStyle = v.alive ? "rgba(255, 42, 85, 0.55)" : "rgba(0, 240, 255, 0.75)";
      ctx.strokeStyle = v.alive ? "#ff5c7c" : "#00f0ff";
      ctx.lineWidth = 1.8;
      ctx.fillRect(-v.size / 2, -v.size / 2, v.size, v.size);
      ctx.strokeRect(-v.size / 2, -v.size / 2, v.size, v.size);
      ctx.restore();
    }

    // Center crosshair
    const cx = 640;
    const cy = 320;
    const r = 34 + Math.sin(this.time * 5) * 3;
    ctx.save();
    ctx.strokeStyle = this.activeSlotColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r - 10, cy); ctx.lineTo(cx - r + 8, cy);
    ctx.moveTo(cx + r - 8, cy); ctx.lineTo(cx + r + 10, cy);
    ctx.moveTo(cx, cy - r - 10); ctx.lineTo(cx, cy - r + 8);
    ctx.moveTo(cx, cy + r - 8); ctx.lineTo(cx, cy + r + 10);
    ctx.stroke();
    ctx.restore();
  }

  drawBossWaves() {
    const ctx = this.ctx;
    for (let i = 0; i < 3; i++) {
      const progress = ((this.time * 0.9 + i * 0.33) % 1);
      const rad = 40 + progress * 260;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 42, 85, ${(1 - progress) * 0.65})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(760, 290, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawVFX() {
    const ctx = this.ctx;
    // Brushstroke slashes
    for (const s of this.slashes) {
      ctx.save();
      ctx.globalAlpha = s.life;
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 14 * s.life;
      ctx.shadowColor = s.color;
      ctx.shadowBlur = 22;
      ctx.beginPath();
      ctx.arc(0, 0, 125, -1.1, 1.1);
      ctx.stroke();
      ctx.restore();
    }

    // Particles
    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      if (p.char) {
        ctx.font = `900 ${Math.round(p.size * 2.6)}px 'Noto Sans JP', sans-serif`;
        ctx.fillText(p.char, p.x, p.y);
      } else {
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.restore();
    }

    // Floating texts
    for (const t of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = t.life;
      ctx.font = `900 ${t.size}px 'Noto Sans JP', sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color;
      ctx.shadowBlur = 18;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }

    if (this.flashAlpha > 0) {
      ctx.save();
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillStyle = this.flashColor;
      ctx.fillRect(0, 0, this.width, this.height);
      ctx.restore();
    }
  }

  drawMinimap() {
    if (!this.mmCtx || this.scene !== 1) return;
    const ctx = this.mmCtx;
    const w = this.mmCanvas.width;
    const h = this.mmCanvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.fillStyle = "#060b18";
    ctx.fillRect(0, 0, w, h);

    if (this.minimapMode === 2) {
      // Compass mode
      ctx.strokeStyle = "rgba(0,240,255,0.4)";
      ctx.beginPath();
      ctx.moveTo(14, h / 2);
      ctx.lineTo(w - 14, h / 2);
      ctx.stroke();
      const labels = ["W", "NW", "N", "NE", "E"];
      ctx.fillStyle = "#00f0ff";
      ctx.font = "700 11px sans-serif";
      ctx.textAlign = "center";
      labels.forEach((lb, i) => ctx.fillText(lb, 24 + i * 44, h / 2 - 12));
      ctx.fillStyle = "#ff4fd8";
      ctx.fillText("▼ SHIBUYA 109 (120m)", w / 2, h / 2 + 22);
      return;
    }

    // 3D Satellite isometric or 2D flat street grid
    ctx.save();
    if (this.minimapMode === 0) {
      ctx.translate(w / 2, h / 2 + 6);
      ctx.scale(1, 0.58);
      ctx.rotate(-0.35);
      ctx.translate(-w / 2, -h / 2);
    }

    // Roads
    ctx.strokeStyle = "rgba(0, 240, 255, 0.25)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.5); ctx.lineTo(w, h * 0.5);
    ctx.moveTo(w * 0.5, 0); ctx.lineTo(w * 0.5, h);
    ctx.moveTo(20, 10); ctx.lineTo(w - 20, h - 10);
    ctx.stroke();

    // 3D wireframe buildings
    const bldgs = [
      [18, 12, 46, 26], [148, 12, 54, 24],
      [22, 62, 52, 26], [146, 62, 56, 24]
    ];
    bldgs.forEach(([bx, by, bw, bh]) => {
      ctx.fillStyle = "rgba(0, 240, 255, 0.14)";
      ctx.strokeStyle = "rgba(0, 240, 255, 0.55)";
      ctx.lineWidth = 1.2;
      ctx.fillRect(bx, by, bw, bh);
      ctx.strokeRect(bx, by, bw, bh);
      if (this.minimapMode === 0) {
        ctx.strokeRect(bx - 4, by - 7, bw, bh);
      }
    });

    // Neon pink route line
    const px = this.playerX * w;
    const py = this.playerY * h;
    ctx.strokeStyle = "#ff4fd8";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(w * 0.5, h * 0.5);
    ctx.lineTo(w * 0.72, h * 0.24);
    ctx.stroke();

    // Player arrow
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(px, py, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Waypoint dot
    ctx.fillStyle = "#ff4fd8";
    ctx.beginPath();
    ctx.arc(w * 0.72, h * 0.24, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.drawBackdrop();
    if (this.scene === 1) this.drawExplorationOverlay();
    if (this.scene === 3) this.drawPurgeVoxels();
    if (this.scene === 5) this.drawBossWaves();
    this.drawVFX();
    ctx.restore();

    this.drawMinimap();
  }
}

window.GameVisualEngine = GameVisualEngine;

})();
