(function () {
  const THREE = window.THREE;
  const Data = window.KotobaData;
  const Sound = window.KotobaSound;
  const Toon = window.KotobaToon;
  const Study = window.KotobaStudy;
  // Cycle 191: canvas textures bypass the i18n DOM observer, so
  // Korean canvas labels must go through KotobaI18n.t() at draw time
  // (locale switch reloads the page, so creation-time is exact).
  const tKo = (s) => (window.KotobaI18n ? window.KotobaI18n.t(String(s == null ? '' : s)) : String(s == null ? '' : s));

  const mount = document.getElementById('webgl-mount');
  const fxLayer = document.getElementById('world-fx-layer');
  const titleScreen = document.getElementById('title-screen');
  const hudLayer = document.getElementById('hud-layer');
  const purgeCrosshair = document.getElementById('purge-crosshair');
  const chLockLabel = document.getElementById('ch-lock-label');
  const bossHud = document.getElementById('boss-hud');
  const bossTagEl = document.getElementById('boss-tag');
  const bossNameEl = document.getElementById('boss-name');
  const bossWeakEl = document.getElementById('boss-weak');
  const bossHpFill = document.getElementById('boss-hp-fill');
  const bossStaggerFill = document.getElementById('boss-stagger-fill');
  const purgeHud = document.getElementById('purge-hud');
  const purgeScoreEl = document.getElementById('purge-score');
  const purgeTimerEl = document.getElementById('purge-timer');
  const purgeFill = document.getElementById('purge-fill');
  const barHp = document.getElementById('bar-hp');
  const barSp = document.getElementById('bar-sp');
  const barOugi = document.getElementById('bar-ougi');
  const hudYen = document.getElementById('hud-yen');
  const hudQuestText = document.getElementById('hud-quest-text');
  const hudQuestSub = document.getElementById('hud-quest-sub');
  const comboBox = document.getElementById('combo-box');
  const comboNum = document.getElementById('combo-num');
  const comboLbl = document.getElementById('combo-lbl');
  const toastBanner = document.getElementById('toast-banner');
  const minimapWrap = document.getElementById('minimap-wrap');
  const minimapCanvas = document.getElementById('minimap-canvas');
  const minimapCtx = minimapCanvas.getContext('2d');
  const joystickZone = document.getElementById('joystick-zone');
  const joyKnob = document.getElementById('joy-knob');
  const kotobaDock = document.getElementById('kotoba-dock');
  const btnContext = document.getElementById('btn-context');
  const ctxJp = document.getElementById('ctx-jp');
  const ctxSub = document.getElementById('ctx-sub');
  // Cycle 43: nearest-interact labels were rewritten (innerHTML /
  // textContent) every frame in world/interior/outskirts/dungeon.
  // Route every write through this cache; identical labels no-op.
  let ctxLabelCache = '';
  function setCtxLabel(jp, sub, isHtml) {
    const key = (isHtml ? 'h:' : 't:') + jp + '\n' + sub;
    if (key === ctxLabelCache) return;
    ctxLabelCache = key;
    if (isHtml) ctxJp.innerHTML = jp; else ctxJp.textContent = jp;
    ctxSub.textContent = sub;
  }
  const btnAttack = document.getElementById('btn-attack');
  const attackJp = document.getElementById('attack-jp');
  const attackSub = document.getElementById('attack-sub');
  const btnJump = document.getElementById('btn-jump');
  const btnDash = document.getElementById('btn-dash');
  const btnPetAtk = document.getElementById('btn-pet-atk');
  const petAtkSub = document.getElementById('pet-atk-sub');
  const petQuickMenu = document.getElementById('pet-quick-menu');
  const btnOugi = document.getElementById('btn-ougi');
  const ougiPct = document.getElementById('ougi-pct');
  const btnExitMode = document.getElementById('btn-exit-mode');
  const doorFade = document.getElementById('door-fade');
  const trainTransitionEl = document.getElementById('train-transition');

  const ougiModal = document.getElementById('ougi-modal');
  const ougiMeaning = document.getElementById('ougi-meaning');
  const ougiSlotsEl = document.getElementById('ougi-slots');
  const ougiChoicesEl = document.getElementById('ougi-choices');
  const dlgModal = document.getElementById('dialogue-modal');
  const dlgHintText = document.getElementById('dialogue-hint-text');
  const dlgSpeaker = document.getElementById('dlg-speaker');
  const dlgJp = document.getElementById('dlg-jp');
  const dlgKr = document.getElementById('dlg-kr');
  const dlgChoices = document.getElementById('dlg-choices');
  const parryModal = document.getElementById('parry-modal');
  const parryBossLine = document.getElementById('parry-boss-line');
  const parryBossKr = document.getElementById('parry-boss-kr');
  const parryRing = document.getElementById('parry-ring');
  const parryTimeNum = document.getElementById('parry-time-num');
  const parryChoices = document.getElementById('parry-choices');
  const phoneModal = document.getElementById('phone-modal');
  const deathModal = document.getElementById('death-modal');
  const lowHpVignette = document.getElementById('low-hp-vignette');
  const phoneBody = document.getElementById('phone-body');
  const phoneProgFill = document.getElementById('phone-prog-fill');
  const phoneProgPct = document.getElementById('phone-prog-pct');
  const dlgFeedback = document.getElementById('dlg-feedback');
  const titleBootStatus = document.getElementById('title-boot-status');
  const titleBootStatusText = document.getElementById('title-boot-status-text');
  const btnBootRetry = document.getElementById('btn-boot-retry');
  const btnBootReload = document.getElementById('btn-boot-reload');
  const btnStartGame = document.getElementById('btn-start-game');
  const webglLostBanner = document.getElementById('webgl-lost-banner');

  // Cycle 34: boot/loading feedback lives on the title card itself.
  // The HUD toast is inside the hidden HUD layer on the title screen,
  // so loading or failure messages sent there were invisible.
  function showBootStatus(text, opts) {
    const o = opts || {};
    if (!titleBootStatus) return;
    if (titleBootStatusText) titleBootStatusText.textContent = text;
    titleBootStatus.classList.remove('hidden');
    titleBootStatus.classList.toggle('is-error', !!o.error);
    if (o.error) titleBootStatus.dataset.bootError = '1';
    else if (!o.keepError) delete titleBootStatus.dataset.bootError;
    if (btnBootRetry) btnBootRetry.classList.toggle('hidden', !o.retry);
    if (btnBootReload) btnBootReload.classList.toggle('hidden', !o.reload);
  }
  function hideBootStatus() {
    if (titleBootStatus && !titleBootStatus.dataset.bootError) {
      titleBootStatus.classList.add('hidden');
    }
  }
  if (btnBootReload) btnBootReload.addEventListener('click', () => window.location.reload());
  const btnWebglReload = document.getElementById('btn-webgl-reload');
  if (btnWebglReload) btnWebglReload.addEventListener('click', () => window.location.reload());

  // --- THREE.JS SETUP ---
  // Cycle 34: an unguarded renderer constructor (no WebGL, blocked
  // GPU, THREE failed to load) killed the whole script silently and
  // left START dead with no explanation.
  let renderer = null;
  try {
    if (!THREE || !THREE.WebGLRenderer) throw new Error('THREE unavailable');
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (err) {
    console.warn('KotobaGame WebGL unavailable:', err);
    showBootStatus('이 브라우저에서는 3D 그래픽(WebGL)을 시작할 수 없어요. 다른 브라우저에서 열거나, 그래픽 가속을 켠 뒤 새로고침해 주세요.',
      { error: true, reload: true });
    if (btnStartGame) {
      btnStartGame.disabled = true;
      btnStartGame.textContent = '3D를 시작할 수 없어요';
    }
    return;
  }
  // Cycle 43: adaptive quality. pixelRatio was pinned at
  // min(dpr,2) — a 390x844 phone rendered 780x1688 (~1.3M px)
  // even when the GPU could not hold 60fps, with no way down.
  // Frame time is averaged over ~1.2s windows: sustained
  // >20ms steps down (2 -> 1.5 -> 1.25 -> 1, two steps if
  // >28ms), while stepping back up needs 10s of <=17ms frames
  // (hysteresis: a 60Hz vsync frame is 16.7ms, so the up
  // threshold must sit above it and rely on duration), plus a
  // 4s cooldown after every change and a 3s warmup so boot
  // jank never downgrades. Display content is unchanged.
  const QUALITY_STEPS = [2, 1.5, 1.25, 1];
  function qualityNextIndex(idx, avgMs, goodMs) {
    if (avgMs > 28) return Math.min(QUALITY_STEPS.length - 1, idx + 2);
    if (avgMs > 20) return Math.min(QUALITY_STEPS.length - 1, idx + 1);
    if (avgMs <= 17 && goodMs >= 10000) return Math.max(0, idx - 1);
    return idx;
  }
  let qualityIdx = 0;
  let qualityWindowMs = 0;
  let qualityWindowFrames = 0;
  let qualityGoodMs = 0;
  let qualityCooldownUntil = performance.now() + 3000;
  function currentPixelRatio() {
    return Math.min(window.devicePixelRatio || 1, QUALITY_STEPS[qualityIdx]);
  }
  function applyQuality() {
    // Cycle 250: shared guarded/coalesced viewport path.
    applyViewportSize();
  }
  let qualitySampleCount = 0;
  function sampleFrameQuality(frameMs, now) {
    if (!(frameMs > 0) || frameMs > 250) return; // tab switch / gap
    qualitySampleCount++;
    qualityWindowMs += frameMs;
    qualityWindowFrames++;
    if (qualityWindowMs < 1200) return;
    const windowMs = qualityWindowMs;
    const avgMs = windowMs / qualityWindowFrames;
    qualityWindowMs = 0;
    qualityWindowFrames = 0;
    if (now < qualityCooldownUntil) { qualityGoodMs = 0; return; }
    qualityGoodMs = avgMs <= 17 ? qualityGoodMs + windowMs : 0;
    const next = qualityNextIndex(qualityIdx, avgMs, qualityGoodMs);
    if (next !== qualityIdx) {
      qualityIdx = next;
      qualityGoodMs = 0;
      qualityCooldownUntil = now + 4000;
      applyQuality();
    }
  }
  function getQuality() {
    return { step: QUALITY_STEPS[qualityIdx], index: qualityIdx, pixelRatio: currentPixelRatio() };
  }
  renderer.setPixelRatio(currentPixelRatio());
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  // Cycle 70: gentle filmic roll-off keeps sign colours inside the same
  // warm paper/sky palette as the UI instead of clipping to neon.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  mount.appendChild(renderer.domElement);
  // Cycle 34: GPU resets / tab memory pressure can revoke the
  // context. preventDefault lets the browser restore it (three.js
  // re-uploads its own state on restore); meanwhile tell the player
  // instead of leaving a frozen/black canvas. If restore never
  // comes, the banner's reload button is the way out.
  renderer.domElement.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    if (webglLostBanner) webglLostBanner.classList.remove('hidden');
    showBootStatus('그래픽 연결이 끊겼어요. 복구를 기다리는 중이에요. 계속 멈춰 있으면 새로고침해 주세요.',
      { error: true, reload: true });
  });
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    if (webglLostBanner) webglLostBanner.classList.add('hidden');
    if (titleBootStatus) delete titleBootStatus.dataset.bootError;
    hideBootStatus();
    if (typeof showToast === 'function') showToast('그래픽이 복구됐어요.');
  });

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xcfe7ec);
  scene.fog = new THREE.Fog(0xcfe7ec, 82, 255);

  const camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.1, 460);
  scene.add(camera);
  /*VIEWPORT-RESIZE-CORE-START*/
  // Cycle 250: every resize event used to call setPixelRatio +
  // setSize immediately. Dragging a desktop window (or rotating /
  // folding a phone) fires dozens of events per second, and each
  // setSize reallocates the WebGL drawing buffer and re-uploads
  // render targets, so the resize itself janked. A zero-size
  // viewport (minimized / display switch) also produced
  // aspect = Infinity/NaN and a 0x0 buffer that stuck until the
  // next event, and moving the window to a monitor with a
  // different devicePixelRatio at the same CSS size fired no
  // resize at all, leaving a blurry or oversized buffer.
  // Decision: null = skip (invalid size, or nothing changed),
  // otherwise the size to apply exactly once per frame.
  function viewportResizeDecision(width, height, pixelRatio, last) {
    const w = Number(width);
    const h = Number(height);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return null;
    let pr = Number(pixelRatio);
    if (!Number.isFinite(pr) || pr <= 0) pr = 1;
    if (last && last.width === w && last.height === h && last.pixelRatio === pr) return null;
    return { width: w, height: h, pixelRatio: pr, aspect: w / h };
  }
  /*VIEWPORT-RESIZE-CORE-END*/
  let lastViewportSize = viewportResizeDecision(
    window.innerWidth, window.innerHeight, currentPixelRatio(), null);
  const viewportResizeStats = { events: 0, applies: 0 };
  function applyViewportSize() {
    const next = viewportResizeDecision(
      window.innerWidth, window.innerHeight, currentPixelRatio(), lastViewportSize);
    if (!next) return false;
    lastViewportSize = next;
    viewportResizeStats.applies++;
    camera.aspect = next.aspect;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(next.pixelRatio);
    renderer.setSize(next.width, next.height);
    return true;
  }
  let viewportResizeQueued = false;
  function scheduleViewportResize() {
    viewportResizeStats.events++;
    coverMeasureInvalidated = true; // cycle 242: rotation/resize
    if (viewportResizeQueued) return;
    viewportResizeQueued = true;
    requestAnimationFrame(() => {
      viewportResizeQueued = false;
      applyViewportSize();
    });
  }
  // DPR can change without a CSS resize (window moved between
  // monitors, browser zoom on some platforms): watch the current
  // resolution and re-arm after each change.
  function watchDevicePixelRatio() {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(
      '(resolution: ' + (window.devicePixelRatio || 1) + 'dppx)');
    const onChange = () => { scheduleViewportResize(); watchDevicePixelRatio(); };
    if (mq.addEventListener) mq.addEventListener('change', onChange, { once: true });
    else if (mq.addListener) mq.addListener(onChange);
  }
  watchDevicePixelRatio();
  // Cycle 244: reused dialogue camera target (no per-frame Vector3).
  const dialogueCamTarget = new THREE.Vector3();

  // Cycle 70 lighting: sky, fog and horizon share one colour temperature.
  // Saturation is spent on signs and landmarks, not on the whole street.
  const hemiLight = new THREE.HemisphereLight(0xeaf6f4, 0xd8c9a8, 1.05);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xfff0d2, 1.45);
  dirLight.position.set(36, 58, 32);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xf3c6c0, 0.38);
  rimLight.position.set(-28, 22, -26);
  scene.add(rimLight);

  const signWarmLight = new THREE.PointLight(0xffc98a, 0.0, 46);
  signWarmLight.position.set(14, 10, -14);
  scene.add(signWarmLight);

  const signRoseLight = new THREE.PointLight(0xe8a7b8, 0.0, 46);
  signRoseLight.position.set(-14, 10, -14);
  scene.add(signRoseLight);

  const skyDome = Toon.createAnimeSkyDome();
  scene.add(skyDome);

  const TIME_MODES = ['day', 'sunset', 'night'];
  const TIME_ICON_NAMES = { day: 'sun', sunset: 'sunset', night: 'moon' };
  const ico = (name, cls) => (window.KotobaIcon ? window.KotobaIcon(name, cls) : '');
  function setGauge(el, pct) {
    if (!el) return;
    const clamped = Math.max(0, Math.min(1, (Number(pct) || 0) / 100));
    el.style.setProperty('--p', clamped.toFixed(4));
  }
  // Cycle 17: time-of-day starts from the device's local clock on
  // first load; a manual toggle choice persists (separate key, same
  // pattern as kotoba_controls_v1 — profile save untouched). Time of
  // day only swaps visuals/content, it never closes shops.
  /*TIME-CORE-START*/
  function initialTimeMode(hour) {
    const h = ((Number(hour) % 24) + 24) % 24;
    if (h >= 6 && h < 16) return 'day';
    if (h >= 16 && h < 19) return 'sunset';
    return 'night';
  }
  function normalizeTimeChoice(raw) {
    return ['auto', 'day', 'sunset', 'night'].includes(raw) ? raw : null;
  }
  // Cycle 18: accelerated auto cycle. Durations are short enough that
  // a normal session sees at least one transition, long enough that
  // sunset still feels like an event.
  const TIME_DURATIONS = { day: 360, sunset: 180, night: 360 };
  const RAIN_CHANCE = { day: 0.28, sunset: 0.22, night: 0.18 };
  function nextTimeMode(mode) {
    const i = TIME_MODES.indexOf(mode);
    return TIME_MODES[(i + 1) % TIME_MODES.length];
  }
  // Cycle 21: season is derived from the device date only — nothing
  // is saved, so old profiles are untouched. Winter = Dec-Feb
  // (northern hemisphere, matching Shibuya). Christmas week is a
  // separate flag inside winter: Dec 20-26 inclusive.
  function seasonForMonth(month) {
    const m = Number(month);
    if (!(m >= 1 && m <= 12)) return null;
    if (m === 12 || m <= 2) return 'winter';
    if (m <= 5) return 'spring';
    if (m <= 8) return 'summer';
    return 'autumn';
  }
  function isChristmasWeek(month, day) {
    return Number(month) === 12 && Number(day) >= 20 && Number(day) <= 26;
  }
  function seasonInfo(month, day) {
    return {
      season: seasonForMonth(month),
      christmasWeek: isChristmasWeek(month, day)
    };
  }
  // One roll decides clear vs precipitation, so rain and snow can
  // never co-occur. In winter most precipitation falls as snow
  // (more during Christmas week); total precipitation probability
  // is unchanged from cycle 18. Non-winter never snows.
  const SNOW_SHARE = 0.65;
  const SNOW_SHARE_CHRISTMAS = 0.85;
  function rollWeather(mode, rand, season, christmasWeek) {
    const r = rand == null ? Math.random() : rand;
    const precip = RAIN_CHANCE[mode] || 0.2;
    if (r >= precip) return 'clear';
    if (season === 'winter') {
      const share = christmasWeek ? SNOW_SHARE_CHRISTMAS : SNOW_SHARE;
      return r < precip * share ? 'snow' : 'rain';
    }
    return 'rain';
  }
  /*TIME-CORE-END*/
  const TIME_KEY = 'kotoba_time_v1';
  // Cycle 18: 'auto' (default for new players) advances on a timer;
  // an explicit day/sunset/night choice from cycle 17 stays locked
  // until the player cycles the button back to auto.
  let timeChoice = 'auto';
  let currentTimeMode = (() => {
    try {
      const saved = normalizeTimeChoice(localStorage.getItem(TIME_KEY));
      if (saved) {
        timeChoice = saved;
        if (saved !== 'auto') return saved;
      }
    } catch (e) { /* storage unavailable: fall through to local clock */ }
    return initialTimeMode(new Date().getHours());
  })();
  let timeElapsedInMode = 0;
  function currentSeasonInfo() {
    const now = new Date();
    return seasonInfo(now.getMonth() + 1, now.getDate());
  }
  let seasonState = currentSeasonInfo();
  let currentWeather = rollWeather(
    currentTimeMode, null, seasonState.season, seasonState.christmasWeek);
  let rainWordAnnounced = false;
  let snowWordAnnounced = false;
  let christmasAnnounced = false;
  function saveTimeChoice(mode) {
    try { localStorage.setItem(TIME_KEY, mode); } catch (e) { /* storage unavailable */ }
  }

  function setTimeOfDay(mode) {
    currentTimeMode = TIME_MODES.includes(mode) ? mode : 'day';
    if (skyDome && skyDome.userData && skyDome.userData.setSkyMode) {
      skyDome.userData.setSkyMode(currentTimeMode);
    }
    // Dungeon entry recolours these two lights per biome; restoring the
    // street rig must restore their sign-light colours too.
    signWarmLight.color.setHex(0xffc98a);
    signRoseLight.color.setHex(0xe8a7b8);
    if (currentTimeMode === 'day') {
      scene.background.setHex(0xcfe7ec);
      scene.fog.color.setHex(0xcfe7ec);
      hemiLight.color.setHex(0xeaf6f4);
      hemiLight.groundColor.setHex(0xd8c9a8);
      hemiLight.intensity = 1.05;
      dirLight.color.setHex(0xfff0d2);
      dirLight.intensity = 1.45;
      rimLight.color.setHex(0xf3c6c0);
      rimLight.intensity = 0.38;
      signWarmLight.intensity = 0.0;
      signRoseLight.intensity = 0.0;
    } else if (currentTimeMode === 'sunset') {
      scene.background.setHex(0xf2c9a7);
      scene.fog.color.setHex(0xf2c9a7);
      hemiLight.color.setHex(0xffe3bd);
      hemiLight.groundColor.setHex(0x9a7a62);
      hemiLight.intensity = 1.0;
      dirLight.color.setHex(0xffb27d);
      dirLight.intensity = 1.5;
      rimLight.color.setHex(0xe8a7b8);
      rimLight.intensity = 0.5;
      signWarmLight.intensity = 0.28;
      signRoseLight.intensity = 0.38;
    } else {
      scene.background.setHex(0x20343a);
      scene.fog.color.setHex(0x20343a);
      hemiLight.color.setHex(0x8fb4c2);
      hemiLight.groundColor.setHex(0x2b3532);
      hemiLight.intensity = 0.62;
      dirLight.color.setHex(0xb9d2e8);
      dirLight.intensity = 0.58;
      rimLight.color.setHex(0xe8a7b8);
      rimLight.intensity = 0.42;
      signWarmLight.intensity = 1.05;
      signRoseLight.intensity = 0.9;
    }
    // Cycle 18: rain pulls the fog in and dims the key lights; the
    // warm sign light carries more of the scene (wet-street look).
    if (currentWeather === 'rain') {
      scene.fog.near = 52;
      scene.fog.far = 175;
      hemiLight.intensity *= 0.85;
      dirLight.intensity *= 0.72;
    } else if (currentWeather === 'snow') {
      // Cycle 21: snow softens the scene less than rain — fog stays
      // farther out and the key lights dim only slightly.
      scene.fog.near = 74;
      scene.fog.far = 225;
      hemiLight.intensity *= 0.95;
      dirLight.intensity *= 0.88;
    } else {
      scene.fog.near = 82;
      scene.fog.far = 255;
    }
    signWarmLight.distance = 46;
    signRoseLight.distance = 46;
    document.body.classList.toggle('theme-night', currentTimeMode === 'night');
    document.body.classList.toggle('theme-sunset', currentTimeMode === 'sunset');
    if (window.ShibuyaMap && window.ShibuyaMap.setTimeOfDayVisuals) {
      window.ShibuyaMap.setTimeOfDayVisuals(currentTimeMode);
    }
    if (window.ShibuyaProps && window.ShibuyaProps.setTimeOfDay) {
      window.ShibuyaProps.setTimeOfDay(currentTimeMode, currentWeather, seasonState); // cycle 180: ped chat context
    }
    const activeZoneSys = getCustomZoneSystem(state.mode);
    if (activeZoneSys && typeof activeZoneSys.setTimeOfDay === 'function') {
      activeZoneSys.setTimeOfDay(currentTimeMode, currentWeather, seasonState);
    }
    const curDef = getZoneDef(state.mode);
    if (curDef && curDef.id !== 'world' && curDef.id !== 'outskirts'
      && curDef.lighting && curDef.lighting.mode === 'timeOfDay' && curDef.lighting.fog) {
      if (currentTimeMode === 'day' && curDef.lighting.fog.color != null && currentWeather !== 'rain') {
        scene.background.setHex(curDef.lighting.fog.color);
        scene.fog.color.setHex(curDef.lighting.fog.color);
      }
      if (curDef.lighting.fog.near != null) scene.fog.near = curDef.lighting.fog.near;
      if (curDef.lighting.fog.far != null) scene.fog.far = curDef.lighting.fog.far;
    }
    const btnT = document.getElementById('btn-time');
    if (btnT) {
      btnT.innerHTML = ico(TIME_ICON_NAMES[currentTimeMode] || 'sun');
      btnT.classList.toggle('time-auto', timeChoice === 'auto');
      btnT.title = timeChoice === 'auto'
        ? '시간 자동 순환 중 (낮→노을→밤) · 눌러서 고정'
        : '시간대 고정 중 · 눌러서 전환 (자동 순환 포함)';
    }
    if (Sound.setRain) {
      const zDef = getZoneDef(state.mode);
      const allowRain = zDef && zDef.lighting ? !!zDef.lighting.rainAudio
        : ['world', 'outskirts', 'boss'].includes(state.mode);
      Sound.setRain(currentWeather === 'rain' && allowRain);
    }
  }

  // Cycle 18: time/weather words are not in the 852-word codex, so
  // they register as custom deck entries (same path as indoor board
  // words). registerWord is idempotent; the toast only fires on the
  // first registration.
  const TIME_WORDS = {
    day: { word: '朝', reading: 'あさ', meaning: '아침', exampleJa: '朝になりました。', exampleKo: '아침이 되었습니다.' },
    sunset: { word: '夕方', reading: 'ゆうがた', meaning: '저녁 무렵, 해 질 녘', exampleJa: '夕方の空がきれいです。', exampleKo: '저녁 하늘(노을)이 예뻐요.' },
    night: { word: '夜', reading: 'よる', meaning: '밤', exampleJa: '夜の渋谷は明るいです。', exampleKo: '밤의 시부야는 밝아요.' },
    rain: { word: '雨', reading: 'あめ', meaning: '비', exampleJa: '雨が降っています。傘を持ちましたか。', exampleKo: '비가 내리고 있어요. 우산 챙겼어요?' },
    snow: { word: '雪', reading: 'ゆき', meaning: '눈', exampleJa: '雪が降っています。寒いですね。', exampleKo: '눈이 내리고 있어요. 춥네요.' },
    christmas: { word: 'クリスマス', reading: 'くりすます', meaning: '크리스마스', exampleJa: 'メリークリスマス！渋谷で雪が降っています。', exampleKo: '메리 크리스마스! 시부야에 눈이 내리고 있어요.' }
  };
  function registerTimeWord(key) {
    const w = TIME_WORDS[key];
    if (!w || !Study || !Study.registerWord) return false;
    const source = (key === 'rain' || key === 'snow') ? '날씨'
      : key === 'christmas' ? '시즌 이벤트' : '시간대';
    const registered = Study.registerWord({ ...w, source });
    if (registered) {
      window.dispatchEvent(new CustomEvent('kotoba:time-word-discovered',
        { detail: { key, word: w.word } }));
    }
    return registered;
  }

  // Cycle 21: title season badge + live NPC count chip. Both are
  // cosmetic reads (device date / loaded NPC data); the static HTML
  // already carries the correct counts if data has not loaded yet.
  function renderTitleSeasonBadge() {
    const badge = document.getElementById('title-season-badge');
    if (!badge) return;
    if (seasonState.christmasWeek) {
      badge.innerHTML = ico('gift')
        + '<span>크리스마스 주간 · クリスマス — 눈 내리는 시부야에서 시즌 단어를 모아보세요</span>';
      badge.classList.remove('hidden');
    } else if (seasonState.season === 'winter') {
      badge.innerHTML = ico('snowflake')
        + '<span>겨울 시즌 · 冬 — 눈이 내리는 날엔 雪(ゆき) 단어가 도감에 등록돼요</span>';
      badge.classList.remove('hidden');
    } else {
      badge.classList.add('hidden');
    }
  }
  function updateTitleNpcChip() {
    const chip = document.getElementById('title-npc-chip');
    const npcs = Study && Study.db && Study.db.npcs;
    if (chip && npcs && npcs.length) {
      chip.textContent = `음성 NPC ${npcs.length}명과 회화`;
    }
  }
  // Christmas week first entry: register クリスマス once. The toast
  // only fires on the first-ever registration (registerWord is
  // idempotent), and the session flag stops repeat attempts.
  function maybeAnnounceChristmas() {
    if (christmasAnnounced || !seasonState.christmasWeek) return;
    if (!Study || !Study.registerWord) return; // retry on a later entry
    christmasAnnounced = true;
    if (registerTimeWord('christmas')) {
      showToast('メリークリスマス！ — 크리스마스 주간이에요 · 새 단어 クリスマス(くりすます) 등록!', 5600);
      if (Sound.speakJP) Sound.speakJP(TIME_WORDS.christmas.exampleJa, null, 3);
    }
  }

  let timeFadeEl = null;
  function flashTimeFade() {
    if (!timeFadeEl) {
      timeFadeEl = document.createElement('div');
      timeFadeEl.id = 'time-fade';
      timeFadeEl.style.cssText = 'position:absolute;inset:0;background:#14102a;opacity:0;pointer-events:none;z-index:40;transition:opacity .45s ease;';
      document.body.appendChild(timeFadeEl);
    }
    timeFadeEl.style.opacity = '0.55';
    setTimeout(() => { if (timeFadeEl) timeFadeEl.style.opacity = '0'; }, 480);
  }

  function advanceTimeMode() {
    currentTimeMode = nextTimeMode(currentTimeMode);
    timeElapsedInMode = 0;
    const prevWeather = currentWeather;
    seasonState = currentSeasonInfo(); // date may have crossed midnight
    currentWeather = rollWeather(
      currentTimeMode, null, seasonState.season, seasonState.christmasWeek);
    flashTimeFade();
    setTimeOfDay(currentTimeMode);
    const labels = {
      day: '朝になりました — 아침이 밝았어요',
      sunset: '夕方です — 노을이 지고 있어요',
      night: '夜になりました — 간판 불빛이 켜졌어요'
    };
    let msg = labels[currentTimeMode];
    if (registerTimeWord(currentTimeMode)) {
      const w = TIME_WORDS[currentTimeMode];
      msg += ` · 새 단어 ${w.word}(${w.reading}) 등록!`;
    }
    if (currentWeather === 'rain' && prevWeather !== 'rain') {
      msg += ' · 雨が降ってきました — 비가 오기 시작해요';
      if (registerTimeWord('rain')) msg += ' · 새 단어 雨(あめ) 등록!';
      rainWordAnnounced = true;
    } else if (currentWeather === 'snow' && prevWeather !== 'snow') {
      msg += ' · 雪が降ってきました — 눈이 내리기 시작해요';
      if (registerTimeWord('snow')) msg += ' · 새 단어 雪(ゆき) 등록!';
      snowWordAnnounced = true;
    } else if (currentWeather === 'clear' && prevWeather === 'rain') {
      msg += ' · 雨が上がりました — 비가 그쳤어요';
    } else if (currentWeather === 'clear' && prevWeather === 'snow') {
      msg += ' · 雪がやみました — 눈이 그쳤어요';
    }
    showToast(msg, 5200);
    if (Sound.speakJP) Sound.speakJP(TIME_WORDS[currentTimeMode].exampleJa, null, 3);
  }

  // Pause rules: the clock never advances during quizzes, combat,
  // dialogue, modals, or in the dungeon/title. Sitting down runs it
  // 20x so a bench is a deliberate "wait until evening" verb.
  let modalCheckAt = 0;
  let modalOpenCached = false;
  function updateTimeCycle(rawDt) {
    if (timeChoice !== 'auto') return;
    const mode = state.mode;
    if (mode !== 'world' && mode !== 'outskirts' && mode !== 'interior') return;
    if (state.enemies.length > 0 || state.chantActive || state.focusActive
      || (state.boss && state.boss.parryActive)) return;
    if (state.time - modalCheckAt > 0.5) {
      modalCheckAt = state.time;
      modalOpenCached = !!document.querySelector(
        '.overlay-modal:not(.hidden), .phone-overlay:not(.hidden),'
        + ' .dialogue-overlay:not(.hidden), .parry-overlay:not(.hidden)');
    }
    if (modalOpenCached) return;
    const speed = state.player.seated ? 20 : 1;
    timeElapsedInMode += rawDt * speed;
    if (timeElapsedInMode >= (TIME_DURATIONS[currentTimeMode] || 360)) {
      advanceTimeMode();
    }
  }

  // Cycle 18 rain: one pooled Points cloud that follows the player.
  // 900 drops in a 56x28x56 box, local wrap, no per-frame allocation.
  const RAIN_COUNT = 900;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(RAIN_COUNT * 3);
  const rainVel = new Float32Array(RAIN_COUNT);
  const precipPhase = new Float32Array(RAIN_COUNT);
  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 56;
    rainPos[i * 3 + 1] = Math.random() * 28;
    rainPos[i * 3 + 2] = (Math.random() - 0.5) * 56;
    rainVel[i] = 17 + Math.random() * 9;
    precipPhase[i] = Math.random() * Math.PI * 2;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({
    color: 0xa8c8e8, size: 0.14, transparent: true, opacity: 0.55, depthWrite: false
  }));
  rainPoints.visible = false;
  rainPoints.frustumCulled = false;
  scene.add(rainPoints);
  // Cycle 21: the same pooled Points cloud renders snow — bigger
  // white flakes, slow fall with sideways sway, no rain sound
  // (Sound.setRain stays rain-only in setTimeOfDay). Material is
  // swapped only when the weather actually changes.
  let precipVisual = 'rain';
  function applyPrecipVisual(kind) {
    precipVisual = kind;
    if (kind === 'snow') {
      rainPoints.material.color.setHex(0xffffff);
      rainPoints.material.size = 0.34;
      rainPoints.material.opacity = 0.92;
    } else {
      rainPoints.material.color.setHex(0xa8c8e8);
      rainPoints.material.size = 0.14;
      rainPoints.material.opacity = 0.55;
    }
    rainPoints.material.needsUpdate = true;
  }
  function updateRain(rawDt) {
    const snowing = currentWeather === 'snow';
    const show = (currentWeather === 'rain' || snowing)
      && ['world', 'outskirts', 'boss', 'title'].includes(state.mode);
    rainPoints.visible = show;
    if (!show) return;
    if (precipVisual !== currentWeather) applyPrecipVisual(currentWeather);
    const cx = state.mode === 'title' ? 0 : state.player.x;
    const cz = state.mode === 'title' ? 0 : state.player.z;
    rainPoints.position.set(cx, 0, cz);
    for (let i = 0; i < RAIN_COUNT; i++) {
      let x = rainPos[i * 3];
      let y = rainPos[i * 3 + 1];
      let z = rainPos[i * 3 + 2];
      if (snowing) {
        // Derive a slow fall speed from the pooled rain velocity so
        // flakes still vary: roughly 1.2-2.6 m/s vs rain's 17-26.
        y -= (1.2 + (rainVel[i] - 17) / 9 * 1.4) * rawDt;
        x += Math.sin(state.time * 1.4 + precipPhase[i]) * 0.55 * rawDt;
        z += Math.cos(state.time * 1.1 + precipPhase[i]) * 0.35 * rawDt;
      } else {
        y -= rainVel[i] * rawDt;
        x -= 2.6 * rawDt;
      }
      if (y < 0) {
        y = 26 + Math.random() * 2;
        x = (Math.random() - 0.5) * 56;
        z = (Math.random() - 0.5) * 56;
      }
      if (x < -28) x += 56; else if (x > 28) x -= 56;
      if (z < -28) z += 56; else if (z > 28) z -= 56;
      rainPos[i * 3] = x;
      rainPos[i * 3 + 1] = y;
      rainPos[i * 3 + 2] = z;
    }
    rainGeo.attributes.position.needsUpdate = true;
    // First rain/snow of the session teaches 雨/雪 once the player
    // is actually out in it (initial roll included).
    if (state.mode === 'world' || state.mode === 'outskirts') {
      if (!rainWordAnnounced && currentWeather === 'rain') {
        rainWordAnnounced = true;
        if (registerTimeWord('rain')) {
          showToast('雨が降っています — 비가 내리고 있어요 · 새 단어 雨(あめ) 등록!', 5200);
        }
      } else if (!snowWordAnnounced && snowing) {
        snowWordAnnounced = true;
        if (registerTimeWord('snow')) {
          showToast('雪が降っています — 눈이 내리고 있어요 · 새 단어 雪(ゆき) 등록!', 5200);
        }
      }
    }
  }

  const worldGroup = new THREE.Group();
  const interiorGroup = new THREE.Group();
  const outskirtsGroup = new THREE.Group();
  const dungeonGroup = new THREE.Group();
  const purgeGroup = new THREE.Group();
  const bossGroup = new THREE.Group();
  const fxGroup = new THREE.Group();
  scene.add(worldGroup, interiorGroup, outskirtsGroup, dungeonGroup, purgeGroup, bossGroup, fxGroup);
  interiorGroup.visible = false;
  outskirtsGroup.visible = false;
  dungeonGroup.visible = false;
  purgeGroup.visible = false;
  bossGroup.visible = false;

  // Phase 0: Zone table & Three.js group registry (single active zone rendered).
  const Zones = window.KotobaZones || null;
  const zoneGroups = {
    world: worldGroup,
    interior: interiorGroup,
    outskirts: outskirtsGroup,
    dungeon: dungeonGroup,
    purge: purgeGroup,
    boss: bossGroup
  };
  function getZoneDef(id) {
    return Zones && Zones.get ? Zones.get(id) : null;
  }
  function getCustomZoneSystem(zoneId) {
    const def = getZoneDef(zoneId);
    if (!def || !def.loader || !def.loader.global) return null;
    if (def.id === 'outskirts' || def.id === 'dungeon' || def.id === 'interior') return null;
    return window[def.loader.global] || null;
  }
  // Cycle 337: camera drag/pinch/auto-align used to allowlist only
  // world/outskirts/dungeon, so every custom zone (villages + walking
  // roads) ignored camera input entirely — the camera felt frozen on
  // the new roads. Any playable orbit-camera zone accepts camera input;
  // boss keeps its fixed cinematic camera, interior/purge keep theirs.
  function isOrbitCameraMode(mode) {
    const m = mode || state.mode;
    if (m === 'boss') return false;
    if (m === 'world' || m === 'outskirts' || m === 'dungeon') return true;
    const def = getZoneDef(m);
    return !!(def && def.playable && def.camera && def.camera.mode === 'orbit');
  }
  // Cycle 455: dash/jump allowlisted only world/boss/interior/
  // outskirts/dungeon, so every village and walking road (custom zone
  // modes) silently ignored dash and jump input. Any playable zone
  // accepts move actions; title/dialogue/phone overlays do not.
  function isMoveActionMode(mode) {
    const m = mode || state.mode;
    if (m === 'world' || m === 'boss' || m === 'interior'
      || m === 'outskirts' || m === 'dungeon') return true;
    const def = getZoneDef(m);
    return !!(def && def.playable);
  }
  // Cycle 598: ougi hit resolution only exists in these modes (the
  // unleash branches). Villages/roads/interiors show the same ougi
  // button, and firing there burned the full 100% gauge plus a daily
  // chant-reward slot while hitting nothing. Firing is refused there
  // and the gauge is kept, like the cycle-597 heal deferral.
  /*OUGI-MODE-START*/
  function isOugiCombatMode(mode) {
    return mode === 'world' || mode === 'boss'
      || mode === 'dungeon' || mode === 'outskirts';
  }
  /*OUGI-MODE-END*/
  function getZoneGroup(key, createIfMissing) {
    if (!key) return null;
    if (zoneGroups[key]) return zoneGroups[key];
    if (createIfMissing) {
      const grp = new THREE.Group();
      grp.visible = false;
      scene.add(grp);
      zoneGroups[key] = grp;
      return grp;
    }
    return null;
  }

  const colliders = [];

  function buildShibuyaWorld() {
    const groundTex = Toon.createScrambleGroundTexture();
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 110),
      new THREE.MeshToonMaterial({ map: groundTex, gradientMap: Toon.getToonGradient() })
    );
    ground.rotation.x = -Math.PI / 2;
    worldGroup.add(ground);

    Data.buildings.forEach((b) => {
      const accentHex = '#' + b.accent.toString(16).padStart(6, '0');
      if (b.type === 'cylinder') {
        const cyl = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(b.r, b.r * 1.04, b.h, 18), b.color, {}, 1.03);
        cyl.position.set(b.x, b.h / 2, b.z);
        worldGroup.add(cyl);

        for (let y of [8, 15, 22, 28]) {
          const ring = new THREE.Mesh(
            new THREE.TorusGeometry(b.r + 0.25, 0.22, 8, 28),
            new THREE.MeshBasicMaterial({ color: b.accent })
          );
          ring.rotation.x = Math.PI / 2;
          ring.position.set(b.x, y, b.z);
          worldGroup.add(ring);
        }

        const signTex = Toon.makeBillboardTexture(b.sign, b.sub, accentHex, '#180d2c');
        const sign = new THREE.Mesh(new THREE.BoxGeometry(10.5, 5.2, 0.4), new THREE.MeshBasicMaterial({ map: signTex }));
        Toon.addOutline(sign, 1.04, 0x070a14);
        sign.position.set(b.x + 6.2, 11, b.z + 6.2);
        sign.rotation.y = Math.PI / 4;
        worldGroup.add(sign);

        colliders.push({ type: 'circle', x: b.x, z: b.z, r: b.r + 1.0 });
      } else {
        const box = Toon.makeOutlinedMesh(new THREE.BoxGeometry(b.w, b.h, b.d), b.color, {}, 1.025);
        box.position.set(b.x, b.h / 2, b.z);
        worldGroup.add(box);

        const roofTrim = new THREE.Mesh(
          new THREE.BoxGeometry(b.w + 0.4, 0.55, b.d + 0.4),
          new THREE.MeshBasicMaterial({ color: b.accent })
        );
        roofTrim.position.set(b.x, b.h - 0.5, b.z);
        worldGroup.add(roofTrim);

        const winMat = new THREE.MeshBasicMaterial({ color: b.accent, transparent: true, opacity: 0.42 });
        const winBand = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.12, 1.1, b.d + 0.12), winMat);
        for (let wy = 5; wy < b.h - 3; wy += 4.2) {
          const wb = winBand.clone();
          wb.position.set(b.x, wy, b.z);
          worldGroup.add(wb);
        }

        const signTex = Toon.makeBillboardTexture(b.sign, b.sub, accentHex, '#0c132a');
        const signW = Math.min(b.w * 0.86, 13);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(signW, signW * 0.5), new THREE.MeshBasicMaterial({ map: signTex }));
        const dx = -b.x;
        const dz = -b.z;
        const faceZ = Math.abs(dz) >= Math.abs(dx);
        if (faceZ) {
          sign.position.set(b.x, Math.min(11, b.h * 0.55), b.z + Math.sign(dz) * (b.d / 2 + 0.35));
          sign.rotation.y = dz > 0 ? 0 : Math.PI;
        } else {
          sign.position.set(b.x + Math.sign(dx) * (b.w / 2 + 0.35), Math.min(11, b.h * 0.55), b.z);
          sign.rotation.y = dx > 0 ? Math.PI / 2 : -Math.PI / 2;
        }
        worldGroup.add(sign);

        colliders.push({
          type: 'box',
          minX: b.x - b.w / 2 - 0.8,
          maxX: b.x + b.w / 2 + 0.8,
          minZ: b.z - b.d / 2 - 0.8,
          maxZ: b.z + b.d / 2 + 0.8
        });
      }
    });

    // Street Lamps + Vending Machines at Scramble Corners
    const lampCoords = [[-13, -13], [13, -13], [-13, 13], [13, 13]];
    lampCoords.forEach(([lx, lz], i) => {
      const pole = Toon.makeOutlinedMesh(new THREE.CylinderGeometry(0.16, 0.22, 7.5, 8), 0x334155, {}, 1.1);
      pole.position.set(lx, 3.75, lz);
      worldGroup.add(pole);

      const lampGlow = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.35, 0.6),
        new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x8fb4c2 : 0xd96c75 })
      );
      lampGlow.position.set(lx - Math.sign(lx) * 0.7, 7.2, lz);
      worldGroup.add(lampGlow);

      if (i < 2) {
        const vm = Toon.buildVendingMachine3D(i === 0 ? 0x8fb4c2 : 0xd95d4e);
        vm.position.set(lx + Math.sign(lx) * 2.4, 0, lz);
        vm.rotation.y = i === 0 ? Math.PI / 4 : -Math.PI / 4;
        worldGroup.add(vm);
      }
    });

    // Upgraded Ramen Stall + Taisho NPC
    const ramenShop = Toon.buildRamenShop3D();
    ramenShop.position.set(-15.5, 0, 16.5);
    ramenShop.rotation.y = Math.PI * 0.75;
    worldGroup.add(ramenShop);

    // Glowing Guide Beacons for Key Landmarks
    function addGuideBeam(x, z, colorHex) {
      const beam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.45, 22, 10, 1, true),
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
      );
      beam.position.set(x, 11, z);
      worldGroup.add(beam);
    }
    addGuideBeam(-15.5, 16.5, 0xe9b44c);
    addGuideBeam(-29, 2, 0xa97884);
    addGuideBeam(-15, -14, 0xff4da6);
    addGuideBeam(28, -1, 0x8fc79b);
    addGuideBeam(15.5, 15.5, 0xd96c75);
    addGuideBeam(0, -28, 0x8fb4c2);

    // Corrupted [閉] Subway Seal Portal
    const sealGroup = new THREE.Group();
    sealGroup.position.set(15.5, 0, 15.5);
    sealGroup.rotation.y = -Math.PI * 0.75;
    const sealTex = Toon.makeBillboardTexture('閉', 'PURGE GATE', '#d96c75', '#21091b');
    const sealSlab = new THREE.Mesh(new THREE.BoxGeometry(4.4, 4.4, 0.55), new THREE.MeshBasicMaterial({ map: sealTex }));
    Toon.addOutline(sealSlab, 1.06, 0x070a14);
    sealSlab.position.y = 2.4;
    sealGroup.add(sealSlab);
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.14, 8, 24), new THREE.MeshBasicMaterial({ color: 0xd96c75 }));
    sealRing.position.y = 2.4;
    sealGroup.add(sealRing);
    worldGroup.add(sealGroup);

    // Boss Arena Portal
    const bossGate = new THREE.Group();
    bossGate.position.set(0, 0, -28);
    const gateArch = Toon.makeOutlinedMesh(new THREE.TorusGeometry(3.4, 0.36, 10, 24, Math.PI), 0xd96c75, { emissive: 0xd96c75, emissiveIntensity: 0.75 }, 1.08);
    gateArch.position.y = 0.2;
    bossGate.add(gateArch);
    const gateCore = new THREE.Mesh(
      new THREE.CircleGeometry(3.0, 20),
      new THREE.MeshBasicMaterial({ color: 0x4c1d95, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    gateCore.position.y = 1.8;
    bossGate.add(gateCore);
    worldGroup.add(bossGate);

    const pCount = 90;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 70;
      pPos[i * 3 + 1] = 1.5 + Math.random() * 20;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({ color: 0x8fb4c2, size: 0.35, transparent: true, opacity: 0.7 });
    worldGroup.add(new THREE.Points(pGeo, pMat));
  }

  buildShibuyaWorld();

  const hero = Toon.buildProtagonist3D();
  scene.add(hero.root);
  // Cycle 190: protagonist avatar gear (per-slot equip).
  function applyAvatarGear(equipped) {
    if (!window.KotobaAvatarGear) return;
    const eq = equipped || (Study && Study.getAvatarGear
      ? Study.getAvatarGear().equipped : {});
    window.KotobaAvatarGear.applyToHero(hero, eq, THREE, Toon);
  }
  applyAvatarGear();
  window.addEventListener('kotoba:avatar-gear', (e) => {
    applyAvatarGear(e.detail && e.detail.equipped);
  });

  // Adorable 3D Dog Companion ("왕왕이") trotting beside the player!
  const shibaPet = Toon.buildShibaCompanion3D(
    Study && Study.profile ? Study.profile.activeCharacter : 'shiba');
  scene.add(shibaPet.root);
  const petPos = { x: 1.4, z: 14.8, y: 0, vy: 0, yaw: Math.PI, trotPhase: 0 };
  let petJoyTimer = 0;
  let petInitialized = false;
  // Cycle 15: pet-system is lazy; init exactly once whenever it arrives
  // (idle load, command gate, or already present at boot).
  function ensurePetInit() {
    if (petInitialized || !window.ShibuyaPet || !window.ShibuyaPet.init) return;
    petInitialized = true;
    window.ShibuyaPet.init(fxLayer);
  }
  ensurePetInit();
  // Cycle 93: no breed preloadAll. Boot used to download all four
  // dog GLBs (~766KB decoded) though only the active breed is ever
  // mounted; setBreed already loadAsset()s the active breed, and a
  // breed switch in the wardrobe loads that model on demand (the
  // coloured fallback pet shows until it arrives).

  const gauntlet = Toon.buildGauntlet3D();
  gauntlet.group.position.set(0.42, -0.32, -0.76);
  gauntlet.group.visible = false;
  camera.add(gauntlet.group);

  // --- Cycle 14 controls core (pure, unit-testable) -------------------
  /*CONTROLS-CORE-START*/
  function clampNum(v, min, max, def) {
    const n = Number(v);
    if (!Number.isFinite(n)) return def;
    return Math.max(min, Math.min(max, n));
  }
  function normalizeControlsSettings(raw) {
    const r = (raw && typeof raw === 'object') ? raw : {};
    return {
      camSens: clampNum(r.camSens, 0.5, 2.0, 1.0),
      autoAlign: r.autoAlign !== false,
      camDist: clampNum(r.camDist, 14, 38, 21.0),
      // Cycle 19 accessibility: font size step 0/1/2, left-handed
      // layout, telegraph stripe pattern alongside color.
      fontStep: [0, 1, 2].includes(r.fontStep) ? r.fontStep : 0,
      lefty: r.lefty === true,
      telePattern: r.telePattern === true,
      // Cycle 54 motion sensitivity: reduceMotion null follows the
      // OS prefers-reduced-motion setting; true/false is an explicit
      // in-game choice. Haptics default on, separately switchable.
      reduceMotion: r.reduceMotion === true ? true : (r.reduceMotion === false ? false : null),
      haptics: r.haptics !== false,
      // Cycle 55 combat assist: 0 standard, 1 assist, 2 strong assist.
      combatAssist: [0, 1, 2].includes(r.combatAssist) ? r.combatAssist : 0,
      // Cycle 71 contextual HUD: 0 auto-quiet while peacefully
      // exploring, 1 always visible, 2 minimal until pinned/woken.
      hudMode: [0, 1, 2].includes(r.hudMode) ? r.hudMode : 0,
      // Cycle 273: inverted camera pitch for players whose muscle
      // memory expects drag-up to look up (flight-stick style).
      invertCamY: r.invertCamY === true
    };
  }
  // Cycle 273: pitch input sign. Drag/touch/gamepad all funnel
  // through applyCameraDelta, so flipping dy here inverts every
  // camera surface at once; yaw is untouched.
  function cameraPitchDelta(dy, invert) {
    const n = Number(dy);
    if (!Number.isFinite(n)) return 0;
    return invert ? -n : n;
  }
  // Cycle 274: about/credits. The shipped building/road geometry is
  // derived from OpenStreetMap (game/data/shibuya_osm.json meta says
  // so), but no attribution was ever shown to players; ODbL requires
  // it in the produced work. The controls panel now carries an info
  // section (map credit with copyright link, engine/multiplayer
  // credits) and the full-map dialog repeats the map credit. The
  // version line also gives players something concrete to quote in
  // bug reports; only a well-formed build tag is shown.
  /*APP-INFO-CORE-START*/
  function appVersionLabel(version) {
    var v = typeof version === 'string' ? version.trim() : '';
    return /^c\d{1,6}$/.test(v) ? '시부야 코토바 ' + v : '시부야 코토바';
  }
  /*APP-INFO-CORE-END*/
  // Cycle 286: backup reminder. Progress lives only in this
  // browser's localStorage, yet nothing recorded when the player
  // last exported, so a cleared site-data or an evicted storage
  // bucket could erase months of reviews with no warning ever
  // shown. Pure decision: fresh under 30 days, stale at/after,
  // never only counts once there is progress worth losing, and a
  // future timestamp (clock skew) reads as fresh, not stale.
  /*BACKUP-REMINDER-CORE-START*/
  var BACKUP_STALE_DAYS = 30;
  function backupReminderDecision(lastExportAt, nowMs, hasProgress) {
    var now = Number(nowMs);
    if (!Number.isFinite(now) || now <= 0) return { state: 'none', days: null };
    var last = Number(lastExportAt);
    if (!Number.isFinite(last) || last <= 0) {
      return { state: hasProgress ? 'never' : 'none', days: null };
    }
    var days = Math.floor((now - last) / 86400000);
    if (days < 0) days = 0;
    return { state: days >= BACKUP_STALE_DAYS ? 'stale' : 'fresh', days: days };
  }
  /*BACKUP-REMINDER-CORE-END*/
  // Cycle 287: storage persistence status. persist() was fired
  // blindly at module load (study-engine/quest-system) and its
  // result ignored: Chrome usually denies it before engagement or
  // install, so most players were unprotected against eviction
  // and nobody could tell. Pure decision over support + the
  // persisted flag; unknown (not yet queried / query failed)
  // must not claim either way.
  /*STORAGE-PERSISTENCE-CORE-START*/
  function storagePersistenceDecision(supported, persisted) {
    if (!supported) return { state: 'unsupported' };
    if (persisted === true) return { state: 'protected' };
    if (persisted === false) return { state: 'unprotected' };
    return { state: 'unknown' };
  }
  /*STORAGE-PERSISTENCE-CORE-END*/
  // Effective reduced-motion: explicit choice wins, otherwise the OS.
  function motionReduced(setting, osReduced) {
    if (setting === true) return true;
    if (setting === false) return false;
    return !!osReduced;
  }
  // Camera shake amplitude scale (0 = no shake at all).
  function motionShakeScale(reduced) { return reduced ? 0 : 1; }
  // FOV target with the dash/sprint kick removed when reduced: the
  // view stays at the base FOV instead of pumping 54 -> 60.
  function motionFovTarget(base, kickTarget, reduced) {
    return reduced ? base : kickTarget;
  }
  // Cycle 263: the title camera orbited at 0.16 rad/s behind the
  // title card even with motion reduction on -- shake/FOV/hitstop
  // honored the setting, but the one non-essential camera move a
  // vestibular-sensitive player meets first did not. Advance the
  // orbit angle only when motion is allowed; freezing in place
  // (instead of snapping to a fixed angle) means toggling the
  // setting mid-title never jumps the view.
  /*TITLE-ORBIT-CORE-START*/
  function titleOrbitStep(angle, dt, reduced) {
    var a = Number(angle);
    if (!Number.isFinite(a)) a = 0;
    if (reduced) return a;
    var d = Number(dt);
    if (!Number.isFinite(d) || d <= 0) return a;
    return a + Math.min(d, 0.25) * 0.16;
  }
  /*TITLE-ORBIT-CORE-END*/
  // Combat assist profiles. Accessibility help changes only the
  // player's incoming damage and reading/reaction windows; enemy
  // patterns, rewards, achievements and learning signals stay intact.
  // Cycle 362 (user feedback): boss parry quizzes and ougi chant
  // quizzes get twice the solving time (parry 10/14/18s, chant
  // 12/16/20s); ordinary quizzes have no such countdown to change.
  function combatAssistProfile(level) {
    const profiles = [
      { damageMult: 1.0, invuln: 0.55, parryTime: 10.0, perfectWindow: 4.0, chantTime: 12.0, chantPenalty: 1.0 },
      { damageMult: 0.7, invuln: 0.8, parryTime: 14.0, perfectWindow: 5.6, chantTime: 16.0, chantPenalty: 0.7 },
      { damageMult: 0.45, invuln: 1.1, parryTime: 18.0, perfectWindow: 7.2, chantTime: 20.0, chantPenalty: 0.4 }
    ];
    return profiles[[0, 1, 2].includes(level) ? level : 0];
  }
  function assistedDamage(amount, level) {
    const base = Number.isFinite(Number(amount)) ? Number(amount) : 8;
    return Math.max(1, Math.round(base * combatAssistProfile(level).damageMult));
  }
  // Cycle 71 contextual HUD visibility. Pinned information (combat,
  // danger, interaction, notifications, menus) always wins. Auto
  // mode quiets secondary chrome after a calm interval; minimal
  // mode quiets it immediately. Always mode never fades.
  function hudChromeVisible(mode, idleMs, pinned, delayMs) {
    if (pinned) return true;
    if (mode === 1) return true;
    if (mode === 2) return false;
    const idle = Number.isFinite(Number(idleMs)) ? Math.max(0, Number(idleMs)) : 0;
    const delay = Number.isFinite(Number(delayMs)) ? Math.max(0, Number(delayMs)) : 6000;
    return idle < delay;
  }
  function hudWakeTapShouldSuppress(chromeQuiet, statusQuiet, targetKind) {
    return (targetKind === 'chrome' && !!chromeQuiet)
      || (targetKind === 'status' && !!statusQuiet);
  }
  // Sprint hysteresis: enter at near-full tilt, exit well below it, so
  // hovering near one threshold cannot flicker speed/FOV on and off.
  function sprintNext(on, mag) {
    return on ? mag > 0.78 : mag >= 0.92;
  }
  // Dynamic recentering: when the thumb drags past the stick radius the
  // origin follows behind it, keeping the knob at the edge and removing
  // the dead distance on direction reversal.
  function recenterJoyOrigin(origin, thumb, maxR) {
    const dx = thumb.x - origin.x;
    const dy = thumb.y - origin.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= maxR || dist === 0) return { x: origin.x, y: origin.y };
    const excess = dist - maxR;
    return { x: origin.x + (dx / dist) * excess, y: origin.y + (dy / dist) * excess };
  }
  // Spread fingers (curPinch grows) -> camera closer (dist shrinks).
  function pinchZoomDist(startDist, startPinch, curPinch, min, max) {
    if (!(startPinch > 0) || !(curPinch > 0)) return clampNum(startDist, min, max, min);
    return clampNum(startDist * (startPinch / curPinch), min, max, startDist);
  }
  // Walk phase/amplitude proportional to actual ground speed (foot-slide fix).
  function walkPhaseRate(speed) {
    if (!(speed > 0)) return 0;
    return Math.min(19, 3.2 + speed * 0.62);
  }
  function walkAmplitude(speed) {
    return clampNum(0.34 + Math.max(0, speed) * 0.026, 0.38, 0.72, 0.38);
  }
  // Slow, capped yaw step toward the target (camera auto-align).
  function autoAlignStep(yaw, target, dt) {
    let diff = target - yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < 0.04) return yaw;
    const cap = 0.38 * dt;
    const step = Math.max(-cap, Math.min(cap, diff * rateDampFactor(0.55, dt)));
    return yaw + step;
  }
  // Cycling slots fan damage numbers out so multi-hits do not stack.
  function floatTextOffset(slot, jitter) {
    const s5 = ((slot % 5) + 5) % 5;
    const s4 = ((slot % 4) + 4) % 4;
    return { x: (s5 - 2) * 24 + (jitter || 0), y: s4 === 0 ? 0 : -s4 * 16 };
  }
  // Cycle 202: a mouse-origin drag whose button is no longer down is
  // stale -- its mouseup was lost (released outside the window, OS
  // dialog, Alt-Tab). Touch-origin drags carry a touchId and must
  // never be judged by mouse buttons (synthetic mousemove reports 0).
  function mouseDragStale(active, touchId, buttons) {
    return !!active && (touchId === null || touchId === undefined)
      && !(Number(buttons) > 0);
  }
  // Focus-loss events that must drop every held input: the matching
  // keyup/mouseup/touchend may never be delivered to this window.
  function inputResetOnEvent(kind, visibilityState) {
    if (kind === 'blur' || kind === 'pagehide') return true;
    return kind === 'visibilitychange' && visibilityState === 'hidden';
  }
  // Cycle 203: virtual-keyboard inset. On iOS Safari (and Android
  // Chrome's default resizes-visual) the keyboard overlays the page:
  // the layout viewport and 100dvh do not shrink, only
  // visualViewport does, so bottom-anchored text entry (chat panel,
  // phone sheet, study dialog) sat under the keyboard and the player
  // typed blind -- body overflow:hidden also blocks the browser's
  // scroll-into-view rescue. The inset is how much of the layout
  // viewport the keyboard covers; under 80px is browser-chrome
  // show/hide, not a keyboard, and a split/floating keyboard or a
  // pinch-zoomed visual viewport must never claim most of the screen.
  function keyboardInset(innerH, vvH, vvOffsetTop) {
    const ih = Number(innerH), vh = Number(vvH), ot = Number(vvOffsetTop);
    if (!Number.isFinite(ih) || !Number.isFinite(vh) || ih <= 0 || vh <= 0) return 0;
    const inset = ih - vh - (Number.isFinite(ot) ? Math.max(0, ot) : 0);
    if (inset < 80) return 0;
    return Math.min(Math.round(inset), Math.round(ih * 0.7));
  }
  // Text-entry targets that open the virtual keyboard (focus scroll
  // and inset tracking only apply to these, never to buttons,
  // checkboxes, sliders or file pickers).
  function isTextEntryTarget(tagName, type, isContentEditable) {
    if (isContentEditable) return true;
    const tag = String(tagName || '').toUpperCase();
    if (tag === 'TEXTAREA') return true;
    if (tag !== 'INPUT') return false;
    return ['', 'text', 'search', 'email', 'url', 'tel', 'password', 'number']
      .includes(String(type || '').toLowerCase());
  }
  // Cycle 205: Enter is both the game's interact/start key and the
  // browser's button-activation key. A HUD button clicked with the
  // mouse keeps focus, so a later Enter (meant to talk, or pressed
  // with nothing nearby) re-clicked it: another potion drunk, the
  // phone reopened, sound toggled, a save file re-downloaded. The
  // keydown handler only preventDefaulted Enter when an interactable
  // was in range. Decide by focus origin instead: a button focused
  // by keyboard (Tab, so :focus-visible) is a deliberate choice and
  // Enter must activate it; mouse/programmatic focus is leftovers
  // and Enter belongs to the game. Text entry, native dialogs and
  // open modals keep normal UI activation.
  function enterKeyDecision(ctx) {
    const c = ctx || {};
    if (c.textEntry || c.dialogOpen || c.modalOpen) return 'pass';
    if (c.focusIsButton && c.focusVisible) return 'pass';
    if (c.mode === 'title') return 'start';
    return c.nearestInteract ? 'interact' : 'block';
  }
  // Pointer-activated world HUD buttons should not keep focus at
  // all: lingering focus also swallows arrow-key scrolling and
  // shows a focus ring mid-game. Keyboard/programmatic clicks
  // (detail 0) and buttons inside overlay UI (phone, dialogue,
  // dialogs, chat, controls panel) keep their focus.
  function shouldBlurAfterPointerClick(detail, inOverlay) {
    return Number(detail) > 0 && !inOverlay;
  }
  // Cycle 260: the world keydown handler never checked modifier
  // keys, so browser/OS shortcuts doubled as game actions: Ctrl+F
  // was preventDefaulted into interact (find never opened), Ctrl+C
  // opened the photo card, Ctrl+P the phone, Ctrl+Q the ougi,
  // Ctrl+J slashed, and Ctrl+WASD set movement keys. Shift stays a
  // game modifier (dash, Shift+Q ougi); Ctrl/Cmd/Alt belong to the
  // browser. Text entry already returned earlier, so AltGr typing
  // in inputs is untouched.
  /*MODIFIER-KEY-CORE-START*/
  function modifierShortcutDecision(ctx) {
    const c = ctx || {};
    return (c.ctrlKey || c.metaKey || c.altKey) ? 'browser' : 'game';
  }
  /*MODIFIER-KEY-CORE-END*/
  // Cycle 261: the world keydown modal gate listed only phone,
  // dialogue, ougi and death, but the controls panel, chat panel
  // and pet menu are layers too (aria-modal / gamepad focus nav
  // already treat them so). With focus on a button inside them,
  // WASD set movement keys and J/H/P slashed, drank a potion and
  // opened the phone behind the open layer.
  /*WORLD-KEY-LAYER-CORE-START*/
  function worldKeyLayerDecision(ctx) {
    const c = ctx || {};
    return (c.phone || c.dialogue || c.ougi || c.death
      || c.controls || c.chat || c.petMenu) ? 'layer' : 'world';
  }
  /*WORLD-KEY-LAYER-CORE-END*/
  // Cycle 262: numpad keys were dead in the world. The keydown
  // handler matched e.code 'Enter' and /^Digit[1-9]$/ only, so a
  // full-size keyboard's NumpadEnter never started/interacted and
  // Numpad1-9 never picked a parry/chant choice (boot-loader's
  // IME guard uses e.key, where numpad Enter already reads
  // 'Enter'). Normalize numpad codes to their main-cluster twins
  // before any world handling; keyup normalizes too so held-key
  // state set by NumpadEnter clears on release. Numpad0 and the
  // operators stay unmapped -- no world action owns them.
  /*NUMPAD-KEY-CORE-START*/
  function numpadCodeDecision(code) {
    const c = String(code || '');
    if (c === 'NumpadEnter') return 'Enter';
    const m = /^Numpad([1-9])$/.exec(c);
    return m ? 'Digit' + m[1] : c;
  }
  /*NUMPAD-KEY-CORE-END*/
  // Cycle 269: paste import. The only code-import path was the
  // "저장 코드 붙여넣기" button calling navigator.clipboard
  // .readText(), which is permission-gated: Firefox needs the
  // clipboard-read permission, Safari shows its own paste prompt
  // and can reject, and a copied save FILE cannot be read that
  // way at all. A paste event hands the clipboard over with no
  // permission prompt, so Ctrl/⌘+V anywhere outside a text field
  // now routes a save code (or copied .json file) into the same
  // offerImport confirm flow. Editable targets keep native
  // paste; anything that does not look like a save envelope is
  // ignored silently so a stray paste never opens the panel.
  /*PASTE-IMPORT-CORE-START*/
  function pasteImportDecision(ctx) {
    const c = ctx || {};
    if (c.editable) return 'allow';
    if (c.hasFiles) return 'file';
    const text = String(c.text || '').trim();
    const max = Number(c.maxBytes);
    if (text.length < 2) return 'ignore';
    if (Number.isFinite(max) && max > 0 && text.length > max) {
      return 'ignore';
    }
    if (text[0] !== '{' || text[text.length - 1] !== '}') {
      return 'ignore';
    }
    if (text.indexOf('"shibuya-kotoba"') === -1) return 'ignore';
    return 'text';
  }
  /*PASTE-IMPORT-CORE-END*/
  // Cycle 646: save-import reads (file picker, clipboard button,
  // drop/paste file) resolve asynchronously with no ordering. A slow
  // earlier read finishing after a newer import armed overwrote
  // pendingImport (same button: the confirm tap then applied the
  // stale save the status line no longer described; invalid stale
  // reads also disarmed the newer offer). Only the latest read may
  // arm, report errors, or toast.
  /*IMPORT-READ-CORE-START*/
  function importReadDecision(seq, currentSeq) {
    return Number(seq) > 0 && Number(seq) === Number(currentSeq)
      ? 'apply' : 'stale';
  }
  /*IMPORT-READ-CORE-END*/
  // Cycle 206: reading a long dialogue, lesson or diary entry means
  // no touches for a while, so the phone auto-locked mid-read (and
  // on iOS the return trip can reload the page). Hold a screen wake
  // lock from game start until the page hides. The browser releases
  // it automatically on hide, so re-acquire on return; a system
  // release while visible (low battery, power saving) must not spin
  // a re-request loop -- cool down and retry on a later gesture.
  function wakeLockDecision(ctx) {
    const c = ctx || {};
    if (!c.supported) return 'none';
    const want = !!c.started && !!c.visible;
    if (!want) return c.hasLock ? 'release' : 'none';
    if (c.hasLock || c.pending) return 'none';
    const sinceFail = Number(c.sinceFailMs);
    if (Number.isFinite(sinceFail) && sinceFail >= 0 && sinceFail < 15000) return 'none';
    return 'request';
  }
  // Cycle 208: gamepad (standard mapping). The game had touch and
  // keyboard only, so a desktop player with a controller -- the
  // natural way to play a 3D action game on PC -- got nothing.
  // Radial deadzone with rescale: drift inside 0.18 reads as zero,
  // full tilt still reaches magnitude 1 (sprint threshold), and
  // direction is preserved. Garbage axes read as centered.
  function gamepadStick(x, y) {
    const ax = Number(x), ay = Number(y);
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) return { x: 0, y: 0, mag: 0 };
    const raw = Math.hypot(ax, ay);
    if (raw <= 0.18) return { x: 0, y: 0, mag: 0 };
    const mag = Math.min(1, (raw - 0.18) / 0.82);
    const curve = Math.pow(mag, 1.2);
    return { x: (ax / raw) * curve, y: (ay / raw) * curve, mag: curve };
  }
  // Standard-mapping button index -> game action. D-pad doubles as
  // parry/chant choices 1-4 (keyboard 1-9 equivalent).
  function gamepadButtonAction(index) {
    const map = {
      0: 'interact-jump', 1: 'dash', 2: 'attack', 3: 'pet',
      4: 'ougi', 5: 'dash', 6: 'potion', 7: 'attack',
      8: 'map', 9: 'phone',
      12: 'choice-0', 13: 'choice-1', 14: 'choice-2', 15: 'choice-3'
    };
    return map[index] || null;
  }
  // Cycle 210: gamepad UI navigation. Cycle 208 wired the pad for
  // the world (Start opens the Kotoba note) but every button was
  // gated off while a modal was open, so a pad player who opened
  // the note, a dialogue or a dialog had to reach for the mouse or
  // touch to close or choose anything. While a layer is open the
  // pad drives focus instead: D-pad / left stick moves, A
  // activates, B goes back (same top-layer close as the Android
  // back button), Start toggles the note.
  function gamepadUiAction(index) {
    const map = {
      0: 'activate', 1: 'back', 9: 'phone-toggle',
      12: 'focus-prev', 13: 'focus-next',
      14: 'focus-prev', 15: 'focus-next'
    };
    return map[index] || null;
  }
  // Focus index step with wrap; -1 (nothing focused yet) lands on
  // the first item going forward, the last going backward.
  function padFocusStep(current, count, delta) {
    const n = Math.floor(Number(count));
    if (!Number.isFinite(n) || n <= 0) return -1;
    const cur = Math.floor(Number(current));
    if (!Number.isFinite(cur) || cur < 0 || cur >= n) {
      return delta < 0 ? n - 1 : 0;
    }
    return (((cur + (delta < 0 ? -1 : 1)) % n) + n) % n;
  }
  // Left-stick menu direction: dominant axis past 0.55, so a
  // diagonal shove picks one direction instead of jittering.
  function padStickDirection(x, y) {
    const ax = Number(x), ay = Number(y);
    if (!Number.isFinite(ax) || !Number.isFinite(ay)) return null;
    if (Math.max(Math.abs(ax), Math.abs(ay)) < 0.55) return null;
    if (Math.abs(ax) >= Math.abs(ay)) return ax > 0 ? 'right' : 'left';
    return ay > 0 ? 'down' : 'up';
  }
  // One focus step per stick shove: holding a direction must not
  // machine-gun through the list; returning to center re-arms.
  function padDirectionEdge(prev, cur) {
    return cur && cur !== prev ? cur : null;
  }
  // Rising edges only: holding attack must not machine-gun slashes
  // faster than the keyboard path (keydown repeat is the ceiling
  // there, and performSlash has its own combo window).
  // Cycle 253: a pad that (re)appears must baseline, not fire.
  // padPrevButtons started empty, so connecting/reconnecting a
  // controller while A was held (or swapping pads: the poll picks
  // the first connected pad, so unplugging pad 1 silently switches
  // to pad 2) turned every held button into a fresh rising edge --
  // the game started, the hero jumped/attacked, or a menu choice
  // activated, from a press that happened before the pad existed.
  // clearHeldInputs also emptied the baseline, so a button held
  // through Alt-Tab fired again on return. Identity is index+id;
  // any change adopts the current buttons/stick as the baseline
  // and fires nothing that frame. Analog stick movement still
  // applies immediately -- only edges baseline.
  function padIdentityKey(gp) {
    if (!gp) return null;
    const idx = Number(gp.index);
    return (Number.isFinite(idx) ? idx : '?') + '|' + String(gp.id || '');
  }
  function padBaselineDecision(prevKey, curKey) {
    return curKey && curKey === prevKey ? 'poll' : 'baseline';
  }
  function gamepadPressedEdges(prev, cur) {
    const out = [];
    const c = Array.isArray(cur) ? cur : [];
    const pr = Array.isArray(prev) ? prev : [];
    for (let i = 0; i < c.length; i++) {
      if (c[i] && !pr[i]) out.push(i);
    }
    return out;
  }
  /*CONTROLS-CORE-END*/

  const CONTROLS_KEY = 'kotoba_controls_v1';
  const controlsSettings = (() => {
    try { return normalizeControlsSettings(JSON.parse(localStorage.getItem(CONTROLS_KEY) || 'null')); }
    catch (e) { return normalizeControlsSettings(null); }
  })();
  function saveControlsSettings() {
    try { localStorage.setItem(CONTROLS_KEY, JSON.stringify(controlsSettings)); } catch (e) { /* storage unavailable */ }
  }
  // Cycle 19 accessibility application: font scale var for reading
  // surfaces, lefty class for the control layout, and the telegraph
  // pattern flag the dungeon/boss telegraph builders read.
  const FONT_SCALES = [1, 1.18, 1.36];
  const osReducedMotion = (typeof window !== 'undefined' && window.matchMedia)
    ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function isMotionReduced() {
    return motionReduced(controlsSettings.reduceMotion, !!(osReducedMotion && osReducedMotion.matches));
  }
  if (osReducedMotion && osReducedMotion.addEventListener) {
    osReducedMotion.addEventListener('change', () => {
      if (controlsSettings.reduceMotion === null) {
        applyAccessibilitySettings();
        if (typeof renderControlsSettings === 'function') renderControlsSettings();
      }
    });
  }
  function applyAccessibilitySettings() {
    const scale = FONT_SCALES[controlsSettings.fontStep] || 1;
    document.documentElement.style.setProperty('--ui-font-scale', String(scale));
    document.body.classList.toggle('lefty', !!controlsSettings.lefty);
    document.body.classList.toggle('reduce-motion', isMotionReduced());
    window.KotobaTelePattern = !!controlsSettings.telePattern;
    const t = state && state.boss && state.boss.tele;
    if (t) {
      const tex = controlsSettings.telePattern ? telegraphStripeTexture() : null;
      for (const m of [t.fanMat, t.fanFillMat, t.discMat]) {
        if (m) { m.alphaMap = tex; m.needsUpdate = true; }
      }
    }
  }
  let teleStripeTex = null;
  function telegraphStripeTexture() {
    if (teleStripeTex) return teleStripeTex;
    const c = document.createElement('canvas');
    c.width = 64; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, 64, 64);
    g.strokeStyle = '#fff'; g.lineWidth = 13;
    for (let i = -2; i < 5; i++) {
      g.beginPath(); g.moveTo(i * 24 - 16, 72); g.lineTo(i * 24 + 40, -8); g.stroke();
    }
    teleStripeTex = new THREE.CanvasTexture(c);
    teleStripeTex.wrapS = THREE.RepeatWrapping;
    teleStripeTex.wrapT = THREE.RepeatWrapping;
    teleStripeTex.repeat.set(3, 3);
    return teleStripeTex;
  }
  let lastCamDragAt = 0;
  let alignHoldTime = 0;

  const state = {
    mode: 'title',
    zoneId: 'title',
    mpZone: 'city',
    prevMode: 'world',
    time: 0,
    frames: 0,
    fps: 60,
    hp: 100,
    maxHp: 100,
    sp: 100,
    maxSp: 100,
    ougi: 45,
    yen: Study ? Study.profile.yen : 2000,
    purifiedPct: Study ? Study.profile.purifiedPct : 12,
    combo: 0,
    comboTimer: 0,
    dead: false,
    dungeonId: 'shibuya',
    dungeonFloor: 1,
    focusActive: false,
    hitstop: 0,
    shake: 0,
    selectedElemIdx: 0,
    selectedPurgeIdx: 0,
    player: {
      x: 0, y: 0, z: 14, vy: 0, grounded: true, yaw: Math.PI,
      dashTimer: 0, dashCd: 0, dashDirX: 0, dashDirZ: 1, invuln: 0, slowPct: 0, slowTimer: 0,
      slashTimer: 0, slashAnimDur: 0.32, slashCombo: 0, slashComboWindow: 0, walkPhase: 0,
      sprint: false, sprintBlend: 0, animAmp: 0,
      seated: null
    },
    cam: { yaw: 0.22, pitch: 0.64, dist: controlsSettings.camDist, targetFov: 54 },
    interiorCam: { yaw: 0, pitch: 0.56, dist: 14.5 },
    joy: { x: 0, y: 0, active: false, touchId: null },
    pad: { x: 0, y: 0, mag: 0, connected: false }, // cycle 208 gamepad left stick
    camDrag: { active: false, touchId: null, lastX: 0, lastY: 0 },
    moveInput: { mag: 0, ix: 0, iy: 0 },
    keys: {},
    enemies: [],
    // Cycle 57: finite scramble arena bout (four mojibake). Kept in
    // runtime state only; daily reward slots live in the profile.
    arena: { active: false, total: 0, defeated: 0 },
    projectiles: [],
    fxRings: [],
    nearestInteract: null,
    activeDlg: null,
    activeShop: null,
    purge: {
      voxels: [], debris: [], bolts: [],
      totalVoxels: 0, destroyed: 0, score: 0,
      timer: 120, yaw: 0, pitch: 0.08, recoil: 0,
      rewarded: false, runId: 0
    },
    inputBuffer: { attack: 0, dash: 0, jump: 0 },
    boss: {
      model: null, hp: 600, maxHp: 600, stagger: 0, staggeredTimer: 0,
      weakIdx: 2, x: 0, z: -4.5, attackTimer: 2.2, parryTimer: 7.5,
      parryActive: false, parryCountdown: 0, parryData: null, parryIdx: 0, orbs: []
    }
  };

  const gpsBanner = document.getElementById('gps-banner');
  const gpsBannerText = document.getElementById('gps-banner-text');
  // Cycle 43: GPS banner innerHTML was rebuilt every frame; the
  // distance only changes when the rounded metre value does.
  let gpsBannerCache = '';
  const btnGpsClear = document.getElementById('btn-gps-clear');

  let useOsmWorld = false;
  let specialWorldSpots = [];
  let planterHealAt = 0; // cycle 13 planter scent cooldown (ms epoch)
  function cityStampSpots() {
    return ((window.KotobaRpgData && window.KotobaRpgData.STAMP_SPOTS) || [])
      .filter((sp) => sp.zone === 'city');
  }
  // Cycle 15: rpg-data is lazy, so the OSM world may build before stamp
  // spots exist. Marker creation is idempotent and re-runs on rpg load.
  function createStampMarkers() {
    if (!useOsmWorld) return;
    for (const spot of cityStampSpots()) {
      if (markerEls['stamp_' + spot.id]) continue;
      const el = document.createElement('div');
      el.className = 'world-marker interactive-marker shop-door-badge';
      el.style.display = 'none';
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        // Cycle 59: distance gate + GPS fallback live in triggerInteract.
        triggerInteract({ kind: 'stamp_spot', spot });
      });
      fxLayer.appendChild(el);
      markerEls['stamp_' + spot.id] = el;
    }
    refreshStampMarkers();
  }
  function refreshStampMarkers() {
    for (const spot of cityStampSpots()) {
      const el = markerEls['stamp_' + spot.id];
      if (!el) continue;
      const done = window.KotobaRpg && window.KotobaRpg.isStamped && window.KotobaRpg.isStamped(spot.id);
      el.innerHTML = `<span class="nb-ico">${ico('pin')}</span><span class="nb-name">${spot.nameJa}${done ? ' ✓' : ''}</span><span class="nb-title">${spot.nameKo} · 명소 도장</span>`;
      el.classList.toggle('done', !!done);
    }
    if (window.ShibuyaOutskirts && window.ShibuyaOutskirts.refreshLandmarkLabels) {
      window.ShibuyaOutskirts.refreshLandmarkLabels();
    }
  }

  // --- Cycle 12 onboarding: first-minute script -------------------------
  // Goal line -> glowing word orb (collect + pronunciation + codex) ->
  // one NPC line -> one weak mojibake. Returning players skip via a
  // migration check; progress is saved per step so a mid-script exit
  // resumes where it left off. Nothing blocks free play: walking off to
  // Yoyogi ends the script quietly, and manual GPS is never overridden.
  // Cycle 78: XP is not world-entry evidence. Title daily words, the
  // level test and today-plan claims all award XP before START, so the
  // old xp>0 migration permanently skipped onboarding for exactly the
  // new players who tried title content first. Only actual world
  // progress migrates. A legacy done record with no reason and no
  // world progress was probably written by that bug, so offer the
  // script once more; the repaired save carries a reason afterwards.
  /*ONBOARDING-CORE-START*/
  function onboardingDecide(saved, signals) {
    const s = signals || {};
    const worldProgress = !!(s.worldProgress || (s.completed || 0) > 0
      || (s.kills || 0) > 0 || (s.gathered || 0) > 0);
    if (saved && (saved.step === 'word' || saved.step === 'npc' || saved.step === 'mob')
      && !saved.done) {
      return { action: 'resume', step: saved.step, migrate: false, repair: !!saved.repair };
    }
    if (saved && saved.done) {
      if (saved.reason) return { action: 'done', step: 'done', migrate: false };
      if (worldProgress) return { action: 'done', step: 'done', migrate: true };
      return { action: 'start', step: 'word', migrate: false, repair: true };
    }
    if (worldProgress) {
      return { action: 'done', step: 'done', migrate: true };
    }
    return { action: 'start', step: 'word', migrate: false, repair: false };
  }
  function onboardingNext(step, event) {
    if (event === 'zone') return 'done';
    if (step === 'word' && event === 'collect') return 'npc';
    if (step === 'npc' && event === 'talk') return 'mob';
    if (step === 'mob' && event === 'kill') return 'done';
    return step;
  }
  // Cycle 354 (G1 first 30s): the only idle hint fired at 20s and never
  // taught movement itself, so a new player who did not know the stick /
  // WASD got help after most of the first-30-seconds budget was gone.
  // Teach movement at 6s if the player has never moved; the per-step
  // hint still fires at 20s of idleness.
  function onboardingIdleHint(idleMs, hasMoved, moveHinted, stepHinted) {
    if (!hasMoved && !moveHinted && idleMs > 6000) return 'move';
    if (!stepHinted && idleMs > 20000) return 'step';
    return null;
  }
  /*ONBOARDING-CORE-END*/

  const ONBOARDING_KEY = 'kotoba_onboarding_v1';
  const onboarding = {
    active: false, step: null, group: null, orb: null, orbPos: null,
    labelEl: null, npcPos: null, mob: null, gpsMuted: false, repair: false,
    idleSince: 0, idleWarned: false, lastX: 0, lastZ: 0,
    hasMoved: false, moveHinted: false
  };
  function onboardingActive() { return onboarding.active; }

  // --- Cycle 71 contextual HUD -------------------------------------
  // Zelda-like restraint for exploration: the town stays the picture,
  // while status/utility/quest/map/item chrome recedes when nothing
  // needs attention. It is a visual quieting, not removal: hover,
  // keyboard focus, any deliberate input, combat, danger, an
  // interaction prompt, a menu, or an unread phone badge wakes it.
  // The first touch on faded chrome only wakes it, so a player does
  // not accidentally open the phone/map/quest from a ghost button.
  const HUD_SECONDARY_SELECTOR = '.utility-row, #hud-quest, #minimap-wrap, #kotoba-dock, #cozy-item-bar';
  let hudLastWakeAt = performance.now();
  let hudChromeQuiet = false;
  let hudStatusQuiet = false;
  let hudWasHidden = true;
  let hudWakeSuppressUntil = 0;
  let hudWakeSuppressTarget = null;
  function wakeHudChrome(now) {
    hudLastWakeAt = Number.isFinite(now) ? now : performance.now();
    if (hudChromeQuiet || hudStatusQuiet) {
      hudChromeQuiet = false;
      hudStatusQuiet = false;
      hudLayer.classList.remove('hud-chrome-quiet', 'hud-status-quiet', 'hud-utility-pinned');
    }
  }
  function hudTargetKind(target) {
    if (!target || !target.closest || !hudLayer.contains(target)) return null;
    if (target.closest('.hud-status-box')) return 'status';
    if (target.closest(HUD_SECONDARY_SELECTOR)) return 'chrome';
    return null;
  }
  function hudElementVisible(el) {
    return !!(el && !el.classList.contains('hidden'));
  }
  function updateHudChrome(now, uiPausedKnown) {
    const at = Number.isFinite(now) ? now : performance.now();
    const hudHidden = hudLayer.classList.contains('hidden')
      || state.mode === 'title' || state.dead;
    if (hudHidden) {
      hudWasHidden = true;
      hudChromeQuiet = false;
      hudStatusQuiet = false;
      hudLayer.classList.remove('hud-chrome-quiet', 'hud-status-quiet', 'hud-utility-pinned');
      return;
    }
    if (hudWasHidden) {
      hudWasHidden = false;
      wakeHudChrome(at);
    }
    const combat = state.mode === 'boss' || state.mode === 'purge'
      || state.mode === 'dungeon' || state.mode === 'outskirts'
      || state.enemies.length > 0 || !!(state.arena && state.arena.active);
    const lowHp = state.maxHp > 0 && state.hp / state.maxHp <= 0.3;
    const menuOpen = state.mode === 'phone' || state.mode === 'dialogue'
      || (typeof uiPausedKnown === 'boolean' ? uiPausedKnown
        : (typeof isUiPauseOpen === 'function' && isUiPauseOpen()));
    const badge = document.getElementById('phone-badge');
    const buffs = document.getElementById('hud-buffs');
    const utilityPinned = hudElementVisible(badge) || hudElementVisible(btnExitMode);
    const pinnedChrome = combat || lowHp || menuOpen || onboarding.active
      || hudElementVisible(btnContext) || hudElementVisible(petQuickMenu);
    const pinnedStatus = combat || lowHp || menuOpen || onboarding.active
      || state.combo > 0 || hudElementVisible(bossHud)
      || hudElementVisible(purgeHud) || hudElementVisible(buffs);
    const idleMs = Math.max(0, at - hudLastWakeAt);
    hudChromeQuiet = !hudChromeVisible(
      controlsSettings.hudMode, idleMs, pinnedChrome, 6000);
    hudStatusQuiet = !hudChromeVisible(
      controlsSettings.hudMode, idleMs, pinnedStatus, 9000);
    hudLayer.classList.toggle('hud-chrome-quiet', hudChromeQuiet);
    hudLayer.classList.toggle('hud-status-quiet', hudStatusQuiet);
    hudLayer.classList.toggle('hud-utility-pinned', utilityPinned);
  }
  document.addEventListener('pointerdown', (e) => {
    const kind = hudTargetKind(e.target);
    if (hudWakeTapShouldSuppress(hudChromeQuiet, hudStatusQuiet, kind)) {
      e.preventDefault();
      e.stopPropagation();
      hudWakeSuppressUntil = performance.now() + 700;
      hudWakeSuppressTarget = e.target.closest('button') || e.target;
      wakeHudChrome();
      return;
    }
    wakeHudChrome();
  }, true);
  document.addEventListener('click', (e) => {
    if (performance.now() > hudWakeSuppressUntil || !hudWakeSuppressTarget) return;
    const button = e.target && e.target.closest ? e.target.closest('button') : null;
    if (button === hudWakeSuppressTarget || hudWakeSuppressTarget.contains(e.target)) {
      e.preventDefault();
      e.stopPropagation();
      hudWakeSuppressUntil = 0;
      hudWakeSuppressTarget = null;
    }
  }, true);
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'mouse' && hudTargetKind(e.target)) wakeHudChrome();
  }, true);
  document.addEventListener('focusin', (e) => {
    if (hudTargetKind(e.target)) wakeHudChrome();
  }, true);
  window.addEventListener('keydown', () => wakeHudChrome(), true);
  window.addEventListener('wheel', () => wakeHudChrome(), { capture: true, passive: true });
  function saveOnboarding(step, done, reason) {
    try {
      const payload = { step, done: !!done, at: Date.now() };
      if (reason) payload.reason = reason;
      if (onboarding.repair) payload.repair = true;
      localStorage.setItem(ONBOARDING_KEY, JSON.stringify(payload));
    } catch (e) { /* storage unavailable */ }
  }
  function onboardingPill() {
    if (onboarding.step === 'word') return ['온보딩 1/3 · 빛나는 단어 모으기', '交差点(こうさてん) 오브에 다가가세요'];
    if (onboarding.step === 'npc') return ['온보딩 2/3 · 통근객에게 말 걸기', 'GPS를 따라가 한마디 해보세요'];
    return ['온보딩 3/3 · 모지바케 베기', '斬 버튼으로 베어보세요!'];
  }
  function onboardingWaypoint(id, x, z, name) {
    if (onboarding.gpsMuted || !window.ShibuyaNpcs) return;
    const cur = window.ShibuyaNpcs.getWaypoint();
    const curId = String((cur && cur.id) || '');
    // Manual GPS wins, but the auto tracked-quest waypoint (quest:*)
    // is set during world entry before initOnboarding runs; onboarding
    // owns GPS until done, so replace that one (cycle 78 capture).
    if (cur && !curId.startsWith('onboarding:') && !curId.startsWith('quest:')) return;
    if (!cur || cur.id !== id) window.ShibuyaNpcs.setWaypoint({ id, x, z, name, zone: '온보딩' });
  }
  function cleanupOnboardingProps() {
    if (onboarding.group && onboarding.group.parent) onboarding.group.parent.remove(onboarding.group);
    onboarding.group = null;
    onboarding.orb = null;
    onboarding.orbPos = null;
    if (onboarding.labelEl) { onboarding.labelEl.remove(); onboarding.labelEl = null; }
    if (onboarding.mob) {
      state.enemies = state.enemies.filter((e) => e !== onboarding.mob);
      onboarding.mob = null;
    }
  }
  function onboardingGroup() {
    if (!onboarding.group) {
      onboarding.group = new THREE.Group();
      worldGroup.add(onboarding.group);
    }
    return onboarding.group;
  }
  function spawnOnboardingOrb() {
    const yaw = state.player.yaw;
    const raw = {
      x: state.player.x + Math.sin(yaw) * 7,
      z: state.player.z + Math.cos(yaw) * 7
    };
    const pos = resolveWorldCollision(raw.x, raw.z);
    onboarding.orbPos = pos;
    const g = onboardingGroup();
    const orb = new THREE.Group();
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xe9b44c })
    );
    core.position.y = 1.35;
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.28 })
    );
    halo.position.y = 1.35;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 28),
      new THREE.MeshBasicMaterial({ color: 0xe9b44c, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    const tex = Toon.makeBillboardTexture('交差点', 'こうさてん', '#e0aa3e', '#241a04');
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.3, 1.15),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide })
    );
    sign.position.y = 2.55;
    orb.add(core, halo, ring, sign);
    orb.position.set(pos.x, 0, pos.z);
    g.add(orb);
    onboarding.orb = orb;
    const el = document.createElement('div');
    el.className = 'world-marker interactive-marker shop-door-badge';
    el.innerHTML = '<span class="nb-name">交差点</span><span class="nb-title">빛나는 단어 · 다가가면 수집</span>';
    el.style.display = 'none';
    fxLayer.appendChild(el);
    onboarding.labelEl = el;
  }
  function spawnOnboardingMob() {
    const yaw = state.player.yaw;
    const pos = resolveWorldCollision(
      state.player.x + Math.sin(yaw) * 6,
      state.player.z + Math.cos(yaw) * 6
    );
    const elementEl = Data.elements[0];
    const weakEl = Data.elements.find((el) => el.id === 'thunder') || elementEl;
    const model = Toon.buildMojibake3D({ color: elementEl.color, hex: weakEl.hex, kanji: weakEl.kanji });
    model.group.position.set(pos.x, 0, pos.z);
    onboardingGroup().add(model.group);
    const mob = {
      id: 'onboarding_mojibake', name: '弱いモジバケ', weak: weakEl.id, weakEl, elementEl,
      x: pos.x, z: pos.z, hp: 40, maxHp: 40,
      hitFlash: 0, atkCd: 999, model, onboarding: true
    };
    onboarding.mob = mob;
    state.enemies.push(mob);
  }
  function setupOnboardingStep(step, announce) {
    onboarding.step = step;
    onboarding.idleSince = performance.now();
    onboarding.idleWarned = false;
    onboarding.lastX = state.player.x;
    onboarding.lastZ = state.player.z;
    saveOnboarding(step, false);
    if (step === 'word') {
      if (!onboarding.orb) spawnOnboardingOrb();
      onboardingWaypoint('onboarding:word', onboarding.orbPos.x, onboarding.orbPos.z, '빛나는 단어 交差点');
      if (announce) showToast('목표: 빛나는 단어를 모아 도감에 등록하세요! GPS 화살표를 따라가세요.', 5200);
    } else if (step === 'npc') {
      const npc = window.ShibuyaNpcs && window.ShibuyaNpcs.getNpcById
        ? window.ShibuyaNpcs.getNpcById('npc_keigo_excuse-me-pass') : null;
      onboarding.npcPos = npc ? { x: npc.x, z: npc.z } : { x: -5.9, z: 15.8 };
      onboardingWaypoint('onboarding:npc', onboarding.npcPos.x, onboarding.npcPos.z, '통근객에게 말 걸기');
      if (announce) showToast('좋아요! 이제 GPS를 따라 통근객에게 한마디 해보세요.', 4600);
    } else if (step === 'mob') {
      if (!onboarding.mob) spawnOnboardingMob();
      onboardingWaypoint('onboarding:mob', onboarding.mob.x, onboarding.mob.z, '약한 모지바케');
      if (announce) showToast('모지바케가 나타났어요! 斬 버튼으로 베어보세요!', 4600);
    }
    const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest
      ? window.KotobaRpg.getTrackedQuest() : null;
    if (tracked) updateQuestPill(tracked);
  }
  // Cycle 578 (UI audit P1-1): since cycle 576 the first/next main
  // quest is accepted by talking to its giver, so a player with no
  // tracked quest still needs a pointer to that NPC. The pill and
  // GPS below reuse this; accepting stays dialogue-only.
  function nextMainQuest() {
    const Rpg = window.KotobaRpg;
    if (!Rpg || !Rpg.getAvailableQuests) return null;
    if (Rpg.getTrackedQuest && Rpg.getTrackedQuest()) return null;
    const mains = Rpg.getAvailableQuests()
      .filter((q) => q.chain === 'main' && q.giverShopId)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    return mains[0] || null;
  }
  function showFirstGuideToast() {
    try {
      if (localStorage.getItem('kotoba_first_guide_shown')) return;
      const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest
        ? window.KotobaRpg.getTrackedQuest() : null;
      const next = tracked ? null : nextMainQuest();
      if (!tracked && !next) return; // do not spend the one-shot flag
      localStorage.setItem('kotoba_first_guide_shown', '1');
      if (tracked) {
        showToast(`첫 목표: ${tracked.title} — 머리 위 GPS 화살표와 빛기둥을 따라가세요!`, 5200);
      } else {
        showToast(`첫 부탁: ${next.giverName || '의뢰인'}에게 말을 걸어보세요 — 머리 위 GPS 화살표와 빛기둥을 따라가세요!`, 5200);
      }
    } catch (e) { /* storage unavailable */ }
  }
  function onboardingWorldProgress(rpgState) {
    const profile = Study && Study.profile ? Study.profile : null;
    const deck = profile && profile.fsrsDeck ? Object.values(profile.fsrsDeck) : [];
    const completed = profile && profile.completed ? profile.completed : {};
    const daily = profile && profile.daily ? profile.daily : {};
    return !!(
      (rpgState && Array.isArray(rpgState.completedQuests) && rpgState.completedQuests.length)
      || (rpgState && rpgState.stats && (rpgState.stats.totalKills > 0 || rpgState.stats.totalGathered > 0))
      || deck.some((card) => card && String(card.source || '').startsWith('온보딩'))
      || (completed.signs || 0) > 0
      || (completed.parries || 0) > 0
      || (Array.isArray(daily.floors) && daily.floors.length)
      || (profile && profile.shopRegular && Object.keys(profile.shopRegular).length)
      || (profile && profile.npcAffinity && Object.keys(profile.npcAffinity).length)
    );
  }
  function initOnboarding() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(ONBOARDING_KEY) || 'null'); } catch (e) { saved = null; }
    const rpgState = window.KotobaRpg ? window.KotobaRpg.state : null;
    const decision = onboardingDecide(saved, {
      worldProgress: onboardingWorldProgress(rpgState),
      completed: rpgState && Array.isArray(rpgState.completedQuests) ? rpgState.completedQuests.length : 0,
      kills: rpgState && rpgState.stats ? rpgState.stats.totalKills : 0,
      gathered: rpgState && rpgState.stats ? rpgState.stats.totalGathered : 0
    });
    onboarding.repair = !!decision.repair;
    if (decision.action === 'done') {
      if (decision.migrate) saveOnboarding('done', true, 'world-progress');
      showFirstGuideToast();
      return;
    }
    onboarding.active = true;
    onboarding.gpsMuted = false;
    setupOnboardingStep(decision.step, true);
  }
  function finishOnboarding(quiet) {
    if (!onboarding.active) return;
    onboarding.active = false;
    onboarding.step = 'done';
    saveOnboarding('done', true, quiet ? 'zone-skip' : 'completed');
    cleanupOnboardingProps();
    if (window.ShibuyaNpcs) {
      const cur = window.ShibuyaNpcs.getWaypoint();
      if (cur && String(cur.id || '').startsWith('onboarding:')) window.ShibuyaNpcs.setWaypoint(null);
    }
    if (!quiet) {
      spawnOnboardingCompleteVfx();
      showToast('온보딩 완료! 단어 수집·대화·전투를 익혔어요. 이제 첫 퀘스트로!', 4600);
      const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest
        ? window.KotobaRpg.getTrackedQuest() : null;
      questWpKey = null;
      syncQuestWaypoint(tracked);
      updateQuestPill(tracked);
      // The old first-goal toast was deferred until onboarding finished.
      setTimeout(showFirstGuideToast, 4800);
    }
  }
  function advanceOnboarding(event) {
    if (!onboarding.active) return;
    const next = onboardingNext(onboarding.step, event);
    if (next === onboarding.step) return;
    if (next === 'done') { finishOnboarding(event === 'zone'); return; }
    setupOnboardingStep(next, true);
  }
  function collectOnboardingWord() {
    if (Study && Study.registerWord) {
      Study.registerWord({
        word: '交差点', reading: 'こうさてん', meaning: '교차로, 사거리',
        exampleJa: '次の交差点を右に曲がってください。',
        exampleKo: '다음 교차로에서 우회전해 주세요.',
        source: '온보딩 첫 단어'
      });
    }
    Sound.speakJP('こうさてん');
    spawnShockRing(new THREE.Vector3(onboarding.orbPos.x, 1.2, onboarding.orbPos.z), 0xe9b44c, 5.0);
    spawnHitParticles(onboarding.orbPos.x, 1.35, onboarding.orbPos.z, 0xe9b44c, 22, 4.6);
    showToast('도감에 등록! 交差点(こうさてん) = 교차로, 사거리', 3600);
    if (onboarding.orb && onboarding.orb.parent) onboarding.orb.parent.remove(onboarding.orb);
    onboarding.orb = null;
    if (onboarding.labelEl) { onboarding.labelEl.remove(); onboarding.labelEl = null; }
    advanceOnboarding('collect');
  }
  function openOnboardingNpcDialogue() {
    openDialogue({
      kind: 'npc',
      onboardingNpc: true,
      x: onboarding.npcPos ? onboarding.npcPos.x : state.player.x,
      z: onboarding.npcPos ? onboarding.npcPos.z : state.player.z,
      speaker: '통근객',
      hint: '정중하게 한마디 해보세요!',
      jpHtml: '恐れ入りますが、少し通していただけますか？',
      kr: '죄송하지만, 조금 지나가도 될까요?',
      tts: '恐れ入りますが、少し通していただけますか？',
      choices: [
        {
          jp: 'どうぞ、お先にどうぞ。', kr: '네, 먼저 지나가세요.', correct: true,
          reply: 'ありがとうございます！ (고맙습니다!)'
        },
        {
          jp: 'だめです。', kr: '안 돼요.', correct: false,
          reply: '조금 더 정중하게 말해볼까요?'
        }
      ],
      srsWord: {
        word: '恐れ入ります', reading: 'おそれいります', meaning: '죄송합니다만 (정중한 서두)',
        exampleJa: '恐れ入りますが、少し通していただけますか？',
        exampleKo: '죄송하지만, 조금 지나가도 될까요?',
        source: '온보딩 NPC 대화'
      }
    }, true);
  }
  function updateOnboarding(dt) {
    if (!onboarding.active || state.mode !== 'world') return;
    const now = performance.now();
    if (Math.hypot(state.player.x - onboarding.lastX, state.player.z - onboarding.lastZ) > 1.2) {
      onboarding.lastX = state.player.x;
      onboarding.lastZ = state.player.z;
      onboarding.idleSince = now;
      onboarding.hasMoved = true;
    } else {
      const hintKind = onboardingIdleHint(now - onboarding.idleSince,
        onboarding.hasMoved, onboarding.moveHinted, onboarding.idleWarned);
      if (hintKind === 'move') {
        onboarding.moveHinted = true;
        const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
        showToast(coarse
          ? '왼쪽 아래 스틱을 밀어 이동하고, 화면을 드래그하면 카메라가 돌아가요.'
          : 'WASD나 방향키로 이동하고, 화면을 드래그하면 카메라가 돌아가요.', 5200);
      } else if (hintKind === 'step') {
        onboarding.idleWarned = true;
        const hints = {
          word: '빛나는 交差点 오브 쪽으로 걸어가면 단어를 수집할 수 있어요.',
          npc: 'GPS 화살표가 가리키는 통근객에게 다가가 회화 버튼을 눌러보세요.',
          mob: '모지바케 가까이에서 斬 버튼을 눌러 베어보세요!'
        };
        showToast(hints[onboarding.step] || '', 4600);
      }
    }
    if (onboarding.step === 'word' && onboarding.orb && onboarding.orbPos) {
      onboarding.orb.position.y = Math.sin(state.time * 2.6) * 0.16;
      onboarding.orb.rotation.y += dt * 1.4;
      onboardingWaypoint('onboarding:word', onboarding.orbPos.x, onboarding.orbPos.z, '빛나는 단어 交差点');
      if (onboarding.labelEl) {
        const p = projectToScreen(new THREE.Vector3(onboarding.orbPos.x, 3.4, onboarding.orbPos.z));
        if (p.visible) {
          onboarding.labelEl.style.display = 'block';
          onboarding.labelEl.style.left = p.x + 'px';
          onboarding.labelEl.style.top = p.y + 'px';
        } else onboarding.labelEl.style.display = 'none';
      }
      if (Math.hypot(onboarding.orbPos.x - state.player.x, onboarding.orbPos.z - state.player.z) < 2.5) {
        collectOnboardingWord();
      }
    } else if (onboarding.step === 'npc' && onboarding.npcPos) {
      // Refresh from the live NPC entry (sidewalk-adjusted spawn coords).
      const liveNpc = window.ShibuyaNpcs && window.ShibuyaNpcs.getNpcById
        ? window.ShibuyaNpcs.getNpcById('npc_keigo_excuse-me-pass') : null;
      if (liveNpc) onboarding.npcPos = { x: liveNpc.x, z: liveNpc.z };
      onboardingWaypoint('onboarding:npc', onboarding.npcPos.x, onboarding.npcPos.z, '통근객에게 말 걸기');
      const d = Math.hypot(onboarding.npcPos.x - state.player.x, onboarding.npcPos.z - state.player.z);
      if (d < 4.5) {
        state.nearestInteract = { kind: 'onboarding_npc', jpLabel: '会話', subLabel: '통근객에게 말 걸기' };
        btnContext.classList.remove('hidden');
        setCtxLabel('会話', '통근객에게 말 걸기');
      }
    } else if (onboarding.step === 'mob' && onboarding.mob) {
      onboardingWaypoint('onboarding:mob', onboarding.mob.x, onboarding.mob.z, '약한 모지바케');
    }
  }


  /*ARENA-CORE-START*/
  // Cycle 57: the arena is a finite bout, not a respawn button.
  // Full rewards cover one four-enemy bout per day; repeat practice
  // pays token XP only, so restoring the entry cannot reopen the
  // currency/purification farm closed by earlier economy cycles.
  function arenaRewardFor(full) {
    return full
      ? { xp: 12, stamps: 0, yen: 192, purified: 2 }
      : { xp: 3, stamps: 0, yen: 0, purified: 0 };
  }
  function arenaProgressOf(arena, remaining) {
    const total = Math.max(0, Math.floor(Number(arena && arena.total) || 0));
    const defeated = Math.max(0, Math.min(total,
      Math.floor(Number(arena && arena.defeated) || 0)));
    const left = Math.max(0, Math.min(total,
      Math.floor(Number(remaining) || 0)));
    return {
      total,
      defeated,
      remaining: left,
      complete: total > 0 && left === 0 && defeated >= total
    };
  }
  function arenaStartDecision(input) {
    const s = input || {};
    if (s.dead) return 'blocked-dead';
    if (s.mode === 'title') return 'blocked-title';
    if (s.onboarding) return 'blocked-onboarding';
    // Cycle 609: the scramble marker is gone (cycle 547); the arena
    // starts only from the explicit combat-guide button while the
    // player is actually in Shibuya, never as a free teleport home
    // from a village, shop, road, or dungeon.
    if (s.mode !== 'world') return 'blocked-place';
    if (s.active && Number(s.remaining) > 0) return 'resume';
    return 'start';
  }
  /*ARENA-CORE-END*/

  function arenaRemaining() {
    return state.enemies.filter((e) => e.arena).length;
  }
  function clearWorldProjectiles() {
    state.projectiles.forEach((pr) => {
      if (pr.mesh && pr.mesh.parent) pr.mesh.parent.remove(pr.mesh);
    });
    state.projectiles.length = 0;
  }
  function spawnWorldEnemies(opts) {
    const arena = !!(opts && opts.arena);
    state.enemies.forEach((e) => { if (!e.onboarding && e.model.group.parent) e.model.group.parent.remove(e.model.group); });
    state.enemies = state.enemies.filter((e) => e.onboarding);
    let spawned = 0;
    Data.initialEnemies.forEach((cfg) => {
      const weakEl = Data.elements.find((el) => el.id === cfg.weak) || Data.elements[0];
      const elementEl = Data.elements.find((el) => el.id === cfg.element) || weakEl;
      // Body color = own element; badge kanji = weakness to attack with.
      const model = Toon.buildMojibake3D({ color: elementEl.color, hex: weakEl.hex, kanji: weakEl.kanji });
      const safe = resolveWorldCollision(cfg.x, cfg.z);
      model.group.position.set(safe.x, 0, safe.z);
      worldGroup.add(model.group);
      state.enemies.push({
        id: cfg.id, name: cfg.name, weak: cfg.weak, weakEl, elementEl,
        arena, arenaId: arena ? cfg.id : null,
        x: safe.x, z: safe.z,
        hp: Math.round(cfg.hp * enemyScale().hpMult),
        maxHp: Math.round(cfg.hp * enemyScale().hpMult),
        hitFlash: 0, atkCd: 1.8 + Math.random() * 1.4, model
      });
      spawned++;
    });
    if (!arena) state.arena = { active: false, total: 0, defeated: 0 };
    return spawned;
  }
  function startCombatArena() {
    const decision = arenaStartDecision({
      dead: state.dead,
      mode: state.mode,
      onboarding: onboardingActive(),
      active: state.arena.active,
      remaining: arenaRemaining()
    });
    if (decision === 'blocked-dead') {
      showToast('먼저 치료를 마쳐주세요. 그다음 아레나에 도전할 수 있어요.', 3600);
      return false;
    }
    if (decision === 'blocked-title') {
      showToast('먼저 START로 시부야에 들어가주세요.', 3600);
      return false;
    }
    if (decision === 'blocked-onboarding') {
      showToast('첫 안내를 마친 뒤 전투 아레나에 도전할 수 있어요.', 3600);
      return false;
    }
    if (decision === 'blocked-place') {
      showToast('전투 아레나는 시부야에서 시작할 수 있어요. 시부야로 돌아온 뒤 전투 안내에서 도전해 주세요.', 4200);
      return false;
    }
    clearCombatQuizState();
    if (decision === 'resume') {
      const progress = arenaProgressOf(state.arena, arenaRemaining());
      showToast(`전투 아레나 재개! 남은 모지바케 ${progress.remaining}체 (${progress.defeated}/${progress.total} 정화)`, 4200);
      updateQuestPill(null);
      updateHudBars();
      return true;
    }
    clearWorldProjectiles();
    const total = spawnWorldEnemies({ arena: true });
    state.arena = { active: total > 0, total, defeated: 0 };
    if (total > 0) {
      if (Sound.kanjiBreak) Sound.kanjiBreak();
      showToast(`스크램블 전투 아레나 시작! 모지바케 ${total}체를 정화하세요. 속성 약점을 노리면 BREAK!`, 4600, { priority: 'high' });
      updateQuestPill(null);
    }
    updateHudBars();
    return total > 0;
  }
  // One kill funnel for slash, ougi and pet finishing blows. The
  // finishing method must not change the reward or HUNT progress.
  function handleWorldEnemyDefeated(enemy, sourceLabel) {
    if (!enemy) return null;
    if (enemy.onboarding) {
      advanceOnboarding('kill');
      return { onboarding: true };
    }
    // Cycle 650: arena kills count toward stats.totalKills (토벌
    // achievement) without recordKill's HUNT/dex side effects.
    if (window.KotobaRpg && window.KotobaRpg.recordWorldKill) {
      window.KotobaRpg.recordWorldKill();
    } else if (window.KotobaLazy) {
      window.KotobaLazy.load('rpg').then(() => {
        if (window.KotobaRpg && window.KotobaRpg.recordWorldKill) {
          window.KotobaRpg.recordWorldKill();
        }
      }).catch(() => {});
    }
    const full = !Study || !Study.claimRewardSlot
      || Study.claimRewardSlot('arena', Study.ARENA_FULL_REWARD_PER_DAY || 4);
    // Cycle 617: arena decay (+3 XP/kill) was uncapped; bounded
    // decay tier, then practice kills pay nothing.
    const arenaDecay = full || !Study.claimDecayedReward
      ? null : Study.claimDecayedReward('arena');
    const reward = full ? arenaRewardFor(true)
      : arenaDecay && arenaDecay.tier === 'none'
        ? { xp: 0, stamps: 0, yen: 0, purified: 0 }
        : arenaRewardFor(false);
    let progress = null;
    if (enemy.arena && state.arena.active) {
      state.arena.defeated = Math.min(state.arena.total, state.arena.defeated + 1);
      progress = arenaProgressOf(state.arena, arenaRemaining());
      if (progress.complete) {
        state.arena.active = false;
        clearWorldProjectiles();
        spawnArenaClearVfx(arenaClearVfxPlan(progress));
        spawnShockRing(new THREE.Vector3(state.player.x, 0.5, state.player.z), 0xe9b44c, 10.0);
        spawnCelebrationVfx('quest'); // cycle 374
        spawnHitParticles(state.player.x, 1.4, state.player.z, 0xe9b44c, 36, 5.0);
      }
    }
    const rewardText = full
      ? `+${reward.xp} XP, +¥${reward.yen}`
      : arenaDecay && arenaDecay.tier === 'none'
        ? '오늘 아레나 보상은 다 받았어요'
        : `+${reward.xp} XP (오늘 전액 보상 완료)`;
    const prefix = sourceLabel ? `${sourceLabel} ` : '';
    const msg = progress && !progress.complete
      ? `${prefix}${enemy.name} 정화! 아레나 ${progress.defeated}/${progress.total} · ${rewardText}`
      : `${prefix}${enemy.name} 정화 완료! (${rewardText})`;
    const killToastOpts = {
      priority: 'normal',
      combat: true,
      kind: 'kill',
      label: enemy.name,
      xp: reward.xp,
      yen: full ? reward.yen : 0
    };
    if (Study) {
      const res = Study.awardReward({ ...reward, questType: 'HUNT' });
      handleStudyReward(res, msg, killToastOpts);
    } else {
      state.yen += reward.yen;
      state.purifiedPct = Math.min(100, state.purifiedPct + reward.purified);
      showToast(msg, undefined, killToastOpts);
    }
    if (progress && progress.complete) {
      showToast(`전투 아레나 제패! 모지바케 ${progress.total}체를 모두 정화했어요.`, 4600, { priority: 'high' });
    }
    if (progress) updateNpcProgressHud();
    updateHudBars();
    return { full, reward, progress };
  }
  // Peaceful Shibuya streets by default (GTA-style exploration + opt-in combat!)

  function initOsmShibuyaWorld() {
    if (!Study || !Study.db || !Study.db.osm || !window.ShibuyaMap || !window.ShibuyaNpcs) return;
    if (useOsmWorld) return;
    const spots = window.ShibuyaMap.buildWorldFromOsm(worldGroup, Study.db.osm);
    useOsmWorld = true;

    // Position special gates + Shibuya RPG Quest Board & North Outskirts Gate!
    const signPos = spots.signPos || window.ShibuyaMap.resolveCollision(13.5, -13.5, 2.0);
    const boardPos = spots.questBoardPos || window.ShibuyaMap.resolveCollision(-15.5, 13.5, 2.0);
    const northGatePos = spots.northGatePos || window.ShibuyaMap.resolveCollision(0, -24, 2.2);
    const asakusaStationPos = spots.asakusaStationPos || window.ShibuyaMap.resolveCollision(48.5, 34.5, 2.2);
    state.asakusaStationPos = asakusaStationPos;
    const asakusaUnlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('asakusa'));
    const kyotoStationPos = spots.kyotoStationPos || window.ShibuyaMap.resolveCollision(42.5, 42.5, 2.2);
    state.kyotoStationPos = kyotoStationPos;
    const kyotoUnlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('kyoto'));
    specialWorldSpots = [
      { id: 'quest_board', kind: 'quest_board', action: 'rpg_hub', x: boardPos.x, z: boardPos.z, jpLabel: '依頼', subLabel: '퀘스트 게시판', marker: 'クエスト掲示板 (RPG 퀘스트 · 대장간)', color: '#ffd166' },
      { id: 'gate_outskirts', kind: 'outskirts_gate', action: 'outskirts', x: northGatePos.x, z: northGatePos.z, jpLabel: '森林', subLabel: '요요기 숲길 (외곽)', marker: '原宿・代々木公園 숲길 출구 (20층 미궁)', color: '#6fae7c' },
      { id: 'gate_asakusa_train', kind: 'asakusa_station', action: 'asakusa_station', x: asakusaStationPos.x, z: asakusaStationPos.z, jpLabel: '銀座線', subLabel: asakusaUnlocked ? '아사쿠사 빠른 이동' : '아사쿠사행 표 사기', marker: asakusaUnlocked ? '銀座線 浅草行き (아사쿠사 빠른 이동)' : '銀座線 券売機 (아사쿠사행 표 사기)', color: '#eab308' },
      { id: 'gate_kyoto_shinkansen', kind: 'kyoto_station', action: 'kyoto_station', x: kyotoStationPos.x, z: kyotoStationPos.z, jpLabel: '新幹線', subLabel: kyotoUnlocked ? '교토 빠른 이동' : '교토행 신칸센 표 사기', marker: kyotoUnlocked ? '新幹線 京都行き (교토 빠른 이동)' : '新幹線 券売機 (교토행 표 사기)', color: '#3b82f6' },
      { id: 'bb_shibuya', kind: 'billboard', dynamicSign: true, x: signPos.x, z: signPos.z, jpLabel: '解読', subLabel: '간판 퀴즈', marker: '글리치 간판 (무한 퀴즈)', color: '#5b9db8' },
      { id: 'seal_subway', kind: 'seal', action: 'purge', x: spots.purgePos.x, z: spots.purgePos.z, jpLabel: '浄化', subLabel: '1P 복셀 파괴', marker: '渋谷駅 [閉] 1P 파괴', color: '#d96c75' },
      // Cycle 547: scramble arena marker removed (user feedback:
      // tapping it spawned monsters at the crossing unexpectedly).
    ];
    if (window.ShibuyaAssets) {
      window.ShibuyaAssets.mount('dng_torii', worldGroup, { x: northGatePos.x, y: 0, z: northGatePos.z - 1.5, scale: 1.15 });
    }

    // Rebuild markers strictly for the 3 special gates (55 NPCs have their own LOD markers)
    Object.values(markerEls).forEach((el) => el.remove());
    Object.keys(markerEls).forEach((k) => delete markerEls[k]);
    specialWorldSpots.forEach((it) => {
      const el = document.createElement('div');
      el.className = 'world-marker interactive-marker ' + (it.kind === 'seal' || it.kind === 'boss_gate' ? 'seal' : '');
      el.textContent = it.marker;
      el.style.display = 'none';
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        // Cycle 59: was a 22m tap radius (quest board unlimited); the central
        // gate in triggerInteract now caps taps at 9.5m + GPS fallback.
        triggerInteract(it);
      });
      fxLayer.appendChild(el);
      markerEls[it.id] = el;
    });

    // Cycle 13: landmark stamp-rally markers (photo spots). Click far =
    // GPS waypoint, click near = collect the stamp. Cycle 15: created via
    // the idempotent helper because rpg-data may load after the world.
    createStampMarkers();

    // Build 15 detailed 3D Shibuya storefronts flush on real OSM buildings + awnings!
    if (window.ShibuyaMap.buildShopfronts && Study.db.shops) {
      window.ShibuyaMap.buildShopfronts(worldGroup, Study.db.shops);
    }

    // Spawn outdoor NPCs + floating door badges for all 15 enterable shops!
    window.ShibuyaNpcs.spawnNpcs(worldGroup, fxLayer, Study.db.npcs || [], Study, Study.db.shops || []);
    if (window.ShibuyaProps && window.ShibuyaProps.populate) {
      window.ShibuyaProps.populate(worldGroup, Study.db.osm, Study.db.npcs || [], fxLayer);
    }
    setTimeOfDay(currentTimeMode);
    updateNpcProgressHud();

    // Ensure player starts clear at Scramble Crossing
    const startPos = window.ShibuyaMap.resolveCollision(0, 6, 1.5);
    state.player.x = startPos.x;
    state.player.z = startPos.z;
    petPos.x = startPos.x + 1.3;
    petPos.z = startPos.z + 0.8;
  }

  // --- Quest -> GPS waypoint link (cycle 6, first-minute flow) ---
  // The tracked quest always has a destination on the GPS beacon/arrow/
  // banner, so a new player never has to guess where to go. A manual GPS
  // target (map/NPC) is never overridden; clearing GPS suppresses the
  // quest waypoint until the quest or its destination changes.
  let questWpKey = null;
  let questWpSuppressedKey = null;
  function resolveQuestWaypoint(tracked) {
    if (!tracked) {
      const next = nextMainQuest();
      if (!next) return null;
      const shop = Study && Study.db && Study.db.shops
        ? Study.db.shops.find((sh) => sh.id === next.giverShopId) : null;
      return shop ? { x: shop.doorX, z: shop.doorZ, name: `${next.giverName || '의뢰인'}에게 말 걸기`, zone: '퀘스트' } : null;
    }
    const shopDoor = (shopId, label) => {
      const shop = Study && Study.db && Study.db.shops
        ? Study.db.shops.find((sh) => sh.id === shopId) : null;
      return shop ? { x: shop.doorX, z: shop.doorZ, name: label || `${shop.nameKo} 입구`, zone: '퀘스트' } : null;
    };
    const spot = (id) => specialWorldSpots.find((sp) => sp.id === id) || null;
    // Cycle 553: village quests resolve in their own town, not on the
    // Shibuya map; and the board is read-only since cycle 552, so it
    // is never a turn-in destination.
    if (tracked.town) return null;
    if (tracked.ready) {
      return tracked.giverShopId
        ? shopDoor(tracked.giverShopId, `${tracked.giverName || '의뢰인'}에게 보고`) : null;
    }
    if (tracked.targetShopId) return shopDoor(tracked.targetShopId);
    if (tracked.targetZone === 'outskirts' || tracked.targetZone === 'dungeon') {
      const g = spot('gate_outskirts');
      return g ? { x: g.x, z: g.z, name: tracked.targetZone === 'dungeon' ? '요요기 숲길 → 지하 미궁' : '요요기 숲길 출구', zone: '퀘스트' } : null;
    }
    return null;
  }
  function syncQuestWaypoint(tracked) {
    if (onboardingActive()) return; // onboarding owns the GPS until done
    if (!window.ShibuyaNpcs || state.mode !== 'world') return;
    const dest = resolveQuestWaypoint(tracked);
    const guide = tracked || nextMainQuest();
    const key = guide && dest ? `${guide.id}:${tracked && tracked.ready ? 'turnin' : 'go'}:${Math.round(dest.x)},${Math.round(dest.z)}` : null;
    const current = window.ShibuyaNpcs.getWaypoint();
    if (current && !String(current.id || '').startsWith('quest:')) return; // manual GPS wins
    if (!key) {
      if (current) window.ShibuyaNpcs.setWaypoint(null);
      questWpKey = null;
      return;
    }
    if (questWpSuppressedKey === key) return;
    if (questWpKey === key && !current) {
      // Waypoint auto-cleared on arrival (<6m): do not re-add the same one.
      if (Math.hypot(dest.x - state.player.x, dest.z - state.player.z) < 9) return;
    }
    if (!current || questWpKey !== key) {
      window.ShibuyaNpcs.setWaypoint({ id: `quest:${guide.id}`, x: dest.x, z: dest.z, name: dest.name, zone: dest.zone });
      questWpKey = key;
    }
  }

  // Two-line quest pill (cycle 7): title on line 1, objective progress +
  // destination distance on line 2, refreshed on a 0.5s throttle in tick.
  // Cycle 558 (UI audit P1-3): villages and roads used to replace the
  // pill with a static zone label and never refresh it, so a tracked
  // quest vanished exactly where village quests are played. The pill
  // now follows the player through every walkable town/road zone;
  // dungeon/boss/purge keep their own objective labels.
  const QUEST_PILL_MODES = new Set(['world', 'outskirts', 'harajuku',
    'asakusa', 'kyoto', 'osaka', 'okinawa', 'sapporo',
    'road_asakusa', 'road_kaido', 'road_okinawa_port', 'road_sapporo_snow']);
  let zoneQuestLabel = null;
  let questPillAt = 0;
  function updateQuestPill(tracked) {
    if (!hudQuestSub) return;
    if (onboardingActive() && state.mode === 'world') {
      const pill = onboardingPill();
      hudQuestText.textContent = pill[0];
      hudQuestSub.textContent = pill[1];
      hudQuestSub.classList.remove('hidden');
      return;
    }
    if (state.mode === 'world' && state.arena.active) {
      const progress = arenaProgressOf(state.arena, arenaRemaining());
      hudQuestText.textContent = `전투 아레나 · 모지바케 ${progress.defeated}/${progress.total} 정화`;
      hudQuestSub.textContent = `남은 ${progress.remaining}체 · 속성 약점을 노려 BREAK`;
      hudQuestSub.classList.remove('hidden');
      return;
    }
    if (!QUEST_PILL_MODES.has(state.mode) || !tracked) {
      const next = state.mode === 'world' && !tracked ? nextMainQuest() : null;
      if (next) {
        hudQuestText.textContent = `[새 부탁] ${next.giverName || '의뢰인'}에게 말을 걸어보세요`;
        const dest = resolveQuestWaypoint(null);
        const dist = dest ? Math.round(Math.hypot(dest.x - state.player.x, dest.z - state.player.z)) : null;
        hudQuestSub.textContent = dist != null ? `${next.title} · ${dest.name} ${dist}m` : next.title;
        hudQuestSub.classList.remove('hidden');
        return;
      }
      hudQuestSub.classList.add('hidden');
      if (QUEST_PILL_MODES.has(state.mode) && state.mode !== 'world' && zoneQuestLabel) {
        hudQuestText.textContent = zoneQuestLabel;
      }
      return;
    }
    // Cycle 553: ready tag first -- at the end it was the first thing
    // ellipsised away on narrow screens.
    hudQuestText.textContent = tracked.ready ? `[보고 가능!] ${tracked.title}` : tracked.title;
    // Cycle 568: sub-line is HTML so objective item/mob names
    // carry authored-reading ruby; plain parts are escaped.
    const esc = (t) => (Study && Study.escapeHtml ? Study.escapeHtml(t) : String(t));
    const parts = [];
    if (tracked.ready) {
      parts.push(`${esc(tracked.giverName || '의뢰인')}에게 보고`);
    } else if (Array.isArray(tracked.progress) && tracked.progress.length) {
      // Name the objective, not bare numbers: "3/3" alone never said
      // what to hunt or gather once the player left Shibuya.
      const Rpg = window.KotobaRpg;
      const ruby = (ja, reading) => {
        if (Study && Study.buildRubyHtml && reading) {
          const html = Study.buildRubyHtml(ja, reading, Study.profile && Study.profile.pitchAccentOn);
          if (html.includes('<ruby') || !/[一-龯々ヶ]/.test(ja)) return html;
        }
        return Study && Study.annotateKanjiHtml
          ? Study.annotateKanjiHtml(ja, Study.profile && Study.profile.pitchAccentOn)
          : esc(ja);
      };
      const open = tracked.progress.filter((p) => !p.done);
      const shown = (open.length ? open : tracked.progress).slice(0, 2);
      parts.push(shown.map((p) => (Rpg && Rpg.formatObjectiveHtml
        ? Rpg.formatObjectiveHtml(p, ruby) : `${p.cur}/${p.req}`)).join(' · '));
    }
    // Cycle 581/582: village quests resolve in their own town --
    // giver/target shop door, dungeon entrance, or forest exit --
    // so the pill shows distance + a camera-relative direction
    // arrow where the quest is played, not only in Shibuya.
    // Wrong town: name the destination town (once, no duplicate
    // report line). Decode quests have no single door, so they get
    // a text guide instead of coordinates.
    const TOWN_KO = { harajuku: '하라주쿠', asakusa: '아사쿠사', kyoto: '교토',
      osaka: '오사카', okinawa: '오키나와', sapporo: '삿포로' };
    let dest = state.mode === 'world' ? resolveQuestWaypoint(tracked) : null;
    let guideText = null;
    if (!dest && state.mode === 'outskirts') {
      // Cycle 582: Shibuya dungeon quests used to lose guidance the
      // moment the player entered the forest path. Point at the
      // dungeon entrance ahead, or the south return gate when the
      // quest is ready / played back in Shibuya.
      const out = window.ShibuyaOutskirts || {};
      if (tracked.town === 'harajuku' && tracked.targetZone === 'outskirts' && !tracked.ready) {
        guideText = '요요기 숲길에서 채집';
      } else if (tracked.town === 'harajuku' && tracked.ready && out.HARAJUKU_GATE) {
        dest = { x: out.HARAJUKU_GATE.x, z: out.HARAJUKU_GATE.z,
          name: `하라주쿠 게이트 · ${tracked.giverName || '의뢰인'}에게 보고` };
      } else if (!tracked.town && !tracked.ready && tracked.targetZone === 'dungeon' && out.DUNGEON_ENTRANCE) {
        dest = { x: out.DUNGEON_ENTRANCE.x, z: out.DUNGEON_ENTRANCE.z, name: '지하 미궁 입구' };
      } else if (!tracked.town && !tracked.ready && tracked.targetZone === 'outskirts') {
        guideText = '요요기 숲길에서 진행';
      } else if (!tracked.town && out.SHIBUYA_GATE) {
        dest = { x: out.SHIBUYA_GATE.x, z: out.SHIBUYA_GATE.z,
          name: tracked.ready ? `시부야 복귀 게이트 · ${tracked.giverName || '의뢰인'}에게 보고` : '시부야 복귀 게이트' };
      }
    }
    if (!dest && !guideText && state.mode.startsWith('road_')) {
      // Cycle 583: on a road, point at the next-hop gate toward the
      // quest town (or Shibuya) instead of only naming the town.
      const roads = window.ShibuyaRoads;
      const gate = roads && roads.getQuestGate
        ? roads.getQuestGate(state.mode, tracked.town || 'world') : null;
      if (gate) {
        const townKo = tracked.town ? (TOWN_KO[tracked.town] || tracked.town) : '시부야';
        dest = { x: gate.x, z: gate.z, name: tracked.ready
          ? `${gate.label} · ${tracked.giverName || '의뢰인'}에게 보고`
          : (gate.next === tracked.town ? gate.label : `${gate.label} · ${townKo} 방면`) };
      }
    }
    if (!dest && !guideText && tracked.town) {
      const townKo = TOWN_KO[tracked.town] || tracked.town;
      if (state.mode === tracked.town) {
        const sys = getCustomZoneSystem(state.mode);
        if (tracked.ready) {
          const door = sys && sys.getShopDoor ? sys.getShopDoor(tracked.giverShopId) : null;
          if (door) dest = { x: door.x, z: door.z, name: `${tracked.giverName || '의뢰인'}에게 보고` };
        } else if (tracked.targetShopId) {
          const door = sys && sys.getShopDoor ? sys.getShopDoor(tracked.targetShopId) : null;
          if (door) dest = { x: door.x, z: door.z, name: '목표 가게' };
        } else if (tracked.targetZone === 'dungeon') {
          const ent = sys && sys.getDungeonEntrance ? sys.getDungeonEntrance() : null;
          if (ent) dest = { x: ent.x, z: ent.z, name: '던전 입구' };
        } else if (tracked.targetZone === 'outskirts') {
          const exit = sys && sys.getOutskirtsExit ? sys.getOutskirtsExit() : null;
          if (exit) dest = { x: exit.x, z: exit.z, name: '요요기 숲길 출구' };
        } else if (tracked.type === 'decode') {
          guideText = '마을 NPC와 대화';
        }
      } else {
        guideText = tracked.ready
          ? `${townKo} ${tracked.giverName || '의뢰인'}에게 보고`
          : `${townKo}에서 진행`;
      }
    }
    if (!dest && !guideText && !tracked.town) {
      if (state.mode !== 'world' && state.mode !== 'outskirts') {
        guideText = tracked.ready
          ? `시부야 ${tracked.giverName || '의뢰인'}에게 보고`
          : '시부야에서 진행';
      } else if (!tracked.ready && tracked.type === 'decode') {
        // Cycle 582: s4 decode has no target shop/zone, so the pill
        // showed progress only; name where to do the conversations.
        guideText = '시부야 상점 NPC와 대화';
      }
    }
    if ((dest || guideText) && tracked.ready && parts.length && /에게 보고$/.test(parts[0])) parts.shift();
    if (!dest && guideText) parts.push(esc(guideText));
    if (dest) {
      const dx = dest.x - state.player.x;
      const dz = dest.z - state.player.z;
      const dist = Math.round(Math.hypot(dx, dz));
      // Camera-relative bearing: forward (-sin,-cos), right (cos,-sin).
      const yaw = state.cam ? state.cam.yaw : 0;
      const fwd = dx * -Math.sin(yaw) + dz * -Math.cos(yaw);
      const right = dx * Math.cos(yaw) + dz * -Math.sin(yaw);
      const arrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'];
      const idx = ((Math.round(Math.atan2(right, fwd) / (Math.PI / 4)) % 8) + 8) % 8;
      parts.push(`${arrows[idx]} ${esc(dest.name)} ${dist}m`);
    }
    if (parts.length) {
      hudQuestSub.innerHTML = parts.join(' · ');
      hudQuestSub.classList.remove('hidden');
    } else {
      hudQuestSub.classList.add('hidden');
    }
  }

  // Cycle 553: announce the moment a quest becomes ready to report.
  // Before, finishing a hunt in a village dungeon gave no signal at
  // all -- the pill only refreshed in world/outskirts and the badge
  // never counted it. Seed silently so loading with a ready quest
  // does not toast; only transitions announce.
  let questReadySeen = null;
  function checkQuestReadyAlerts() {
    if (!window.KotobaRpg || !window.KotobaRpg.getActiveQuests) return;
    const ready = window.KotobaRpg.getActiveQuests().filter((q) => q.ready);
    const ids = new Set(ready.map((q) => q.id));
    if (questReadySeen) {
      for (const q of ready) {
        if (!questReadySeen.has(q.id)) {
          showToast(`목표 달성! [${q.title}] — ${q.giverName || '의뢰인'}에게 가서 보고하세요`, 4600);
          if (window.KotobaSound && window.KotobaSound.reward) window.KotobaSound.reward();
        }
      }
    }
    questReadySeen = ids;
  }

  // Cycle 8: tracked-quest gather items glow in the outskirts.
  let questHlAt = 0;
  function syncOutskirtsQuestHighlight() {
    if (!window.ShibuyaOutskirts || !window.ShibuyaOutskirts.setQuestHighlight) return;
    const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest ? window.KotobaRpg.getTrackedQuest() : null;
    const ids = tracked && !tracked.ready && Array.isArray(tracked.objectives)
      ? tracked.objectives.filter((o) => o.kind === 'item').map((o) => o.itemId)
      : [];
    window.ShibuyaOutskirts.setQuestHighlight(ids);
  }

  function updateNpcProgressHud() {
    if (!Study) return;
    // Cycle 567: village door badges show !/? quest markers; refresh
    // the current village so a goal completed outdoors flips its
    // shop badge to ? without re-entering the zone.
    const zoneSys567 = getCustomZoneSystem(state.mode);
    if (zoneSys567 && zoneSys567.refreshCompletionStates) {
      zoneSys567.refreshCompletionStates(Study);
    }
    if (window.ShibuyaNpcs) {
      const stats0 = window.ShibuyaNpcs.refreshCompletionStates(Study);
      // Cycle 19: minimap label shows the real NPC total, not a stale 55.
      const mmLbl = document.getElementById('minimap-label');
      if (mmLbl && stats0 && stats0.total > 0) mmLbl.textContent = `MAP · ${stats0.total} NPC`;
    }
    if (state.mode === 'world') {
      const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest ? window.KotobaRpg.getTrackedQuest() : null;
      syncQuestWaypoint(tracked);
      if (tracked || state.arena.active || nextMainQuest()) {
        updateQuestPill(tracked);
      } else if (window.ShibuyaNpcs) {
        if (hudQuestSub) hudQuestSub.classList.add('hidden');
        const stats = window.ShibuyaNpcs.refreshCompletionStates(Study);
        if (stats.total > 0) hudQuestText.textContent = `시부야 대화 ${stats.done} / ${stats.total} · 퀘스트 열기`;
      }
    }
  }

  const markerEls = {};
  Data.interactables.forEach((it) => {
    const el = document.createElement('div');
    el.className = 'world-marker ' + (it.kind === 'seal' || it.kind === 'boss_gate' ? 'seal' : it.kind === 'npc' ? 'npc' : '');
    el.textContent = it.marker;
    el.style.display = 'none';
    fxLayer.appendChild(el);
    markerEls[it.id] = el;
  });

  // Cycle 49: toasts used to share one slot, so a gather/pickup
  // message could erase a parry explanation, reward, or storage
  // warning instantly. Important toasts now keep a minimum dwell
  // and queue FIFO; ordinary feedback can replace ordinary feedback
  // after a short read window, and only the latest ordinary toast
  // waits behind important ones so bursts cannot build a stale line.
  /*TOAST-QUEUE-CORE-START*/
  // Cycle 238: remaining dwell of a scheduled toast advance.
  // Garbage inputs collapse to 0 so a resume never waits forever.
  function toastRemainingMs(delayMs, scheduledAtMs, nowMs) {
    const delay = Number(delayMs);
    const at = Number(scheduledAtMs);
    const now = Number(nowMs);
    if (!Number.isFinite(delay) || delay <= 0) return 0;
    if (!Number.isFinite(at) || !Number.isFinite(now)) return delay;
    return Math.min(delay, Math.max(0, delay - (now - at)));
  }
  function toastPriority(msg, durMs, opts) {
    if (opts && opts.priority === 'high') return 1;
    if (opts && opts.priority === 'normal') return 0;
    if ((Number(durMs) || 0) >= 3400) return 1;
    return /(레벨업|업적|퀘스트 완료|보상 .*수령|주간 목표 달성|목표 달성|단골 Lv\..*달성|정화 \d+단계 달성|스트릭 복구|격파!|제패|영구 해금|저장|실패했어요|새 버전|해설|온보딩 완료|첫 목표:|목표: 빛나는)/.test(String(msg || '')) ? 1 : 0;
  }
  // Cycle 330: coalesce rapid ordinary combat toasts (loot/kill/pet)
  // in-place instead of queueing a backlog that lingers over mobile HUD.
  function mergeCombatToast(prev, next) {
    if (!prev || !next || !prev.combat || !next.combat) return null;
    if (!prev.kind || prev.kind !== next.kind) return null;
    if (prev.kind === 'loot') {
      const count = (prev.mergeCount || 1) + (next.mergeCount || 1);
      const totalQty = (prev.qty || 1) + (next.qty || 1);
      const totalYen = (prev.yen || 0) + (next.yen || 0);
      const sameLabel = !!(prev.label && next.label && prev.label === next.label && !prev.mixedLabels);
      const prefix = next.prefix || prev.prefix || '전리품 획득!';
      const label = next.label || prev.label || '';
      const yenPart = totalYen > 0 ? ` +¥${totalYen}` : '';
      const msg = label
        ? (sameLabel
          ? `${prefix} ${label} ×${totalQty}${yenPart}`
          : `${prefix} ${label} 외 ${count - 1}건${yenPart}`)
        : next.msg;
      return {
        ...next,
        msg,
        dur: Math.min(next.dur, 1600),
        prefix,
        label,
        qty: totalQty,
        yen: totalYen,
        mergeCount: count,
        mixedLabels: !sameLabel
      };
    }
    if (prev.kind === 'kill') {
      const count = (prev.mergeCount || 1) + (next.mergeCount || 1);
      const totalXp = (prev.xp || 0) + (next.xp || 0);
      const totalYen = (prev.yen || 0) + (next.yen || 0);
      const label = next.label || prev.label || '';
      const sameLabel = !!(prev.label && next.label && prev.label === next.label && !prev.mixedLabels);
      const rewardParts = [];
      if (totalXp > 0) rewardParts.push(`+${totalXp} XP`);
      if (totalYen > 0) rewardParts.push(`¥${totalYen}`);
      const rewardStr = rewardParts.length ? ` (${rewardParts.join(', ')})` : '';
      const msg = label
        ? (sameLabel
          ? `${label} ×${count} 처치!${rewardStr}`
          : `${label} 외 ${count - 1}체 처치!${rewardStr}`)
        : next.msg;
      return {
        ...next,
        msg,
        dur: Math.min(next.dur, 1600),
        label,
        xp: totalXp,
        yen: totalYen,
        mergeCount: count,
        mixedLabels: !sameLabel
      };
    }
    if (prev.kind === 'pet') {
      return { ...next, dur: Math.min(next.dur, 1400) };
    }
    return null;
  }
  function createToastQueue(hooks) {
    const show = hooks.show;
    const hide = hooks.hide;
    const setTimer = hooks.setTimer || setTimeout;
    const clearTimer = hooks.clearTimer || clearTimeout;
    const now = hooks.now || (() => performance.now());
    let current = null;
    let queue = [];
    let timer = null;
    // Cycle 238: hiding the page (phone call, app switch) used to
    // keep the dwell timer running -- throttled, but it still
    // advanced the queue unseen, so a level-up / quest / reward
    // toast shown just before the call was gone on return and
    // queued important toasts drained in the background. Pause
    // freezes the remaining dwell; resume continues from it
    // (with a short minimum so the current line is readable).
    // Toasts enqueued while hidden display into the DOM but
    // their dwell only starts on return.
    let paused = false;
    let pausedAt = 0;
    let pendingDelay = null;
    let scheduledAt = 0;
    let scheduledDelay = 0;
    function schedule(delayMs) {
      if (timer !== null) { clearTimer(timer); timer = null; }
      if (paused) { pendingDelay = Math.max(0, delayMs); return; }
      scheduledAt = now();
      scheduledDelay = Math.max(0, delayMs);
      timer = setTimer(advance, scheduledDelay);
    }
    function pause() {
      if (paused) return false;
      paused = true;
      pausedAt = now();
      if (timer !== null) {
        pendingDelay = toastRemainingMs(scheduledDelay, scheduledAt, pausedAt);
        clearTimer(timer);
        timer = null;
      }
      return true;
    }
    function resume() {
      if (!paused) return false;
      paused = false;
      const hiddenMs = Math.max(0, now() - pausedAt);
      // Freeze the read-window clock too: elapsed checks in
      // enqueue must not count the hidden span as reading time.
      if (current) current.shownAt += hiddenMs;
      if (current && pendingDelay !== null) {
        const delay = Math.max(pendingDelay, 600);
        pendingDelay = null;
        schedule(delay);
      }
      return true;
    }
    function display(item) {
      current = { ...item, shownAt: now() };
      show(item.msg);
      schedule(item.dur);
    }
    function advance() {
      timer = null;
      const next = queue.shift();
      if (next) display(next);
      else { current = null; hide(); }
    }
    function enqueue(msg, durMs, priority, meta) {
      const text = String(msg || '');
      if (!text) return false;
      const high = priority ? 1 : 0;
      const combat = !high && !!(meta && meta.combat);
      const defaultDur = high ? 3200 : (combat ? 1500 : 2200);
      const item = {
        msg: text,
        dur: high ? Math.max(3200, Number(durMs) || 3200) : (Number(durMs) || defaultDur),
        priority: high,
        combat,
        kind: combat ? (meta.kind || 'combat') : null,
        prefix: combat ? (meta.prefix || '') : '',
        label: combat ? (meta.label || '') : '',
        qty: combat ? (Number(meta.qty) || 1) : 1,
        xp: combat ? (Number(meta.xp) || 0) : 0,
        yen: combat ? (Number(meta.yen) || 0) : 0,
        mergeCount: 1,
        mixedLabels: false
      };
      const coalesceable = combat && (item.kind === 'loot' || item.kind === 'kill');
      if (!coalesceable && ((current && current.msg === text) || queue.some((q) => q.msg === text))) {
        return false;
      }
      if (!current) { display(item); return true; }
      const elapsed = Math.max(0, (paused ? pausedAt : now()) - current.shownAt);
      if (item.priority) {
        if (!current.priority) {
          queue = queue.filter((q) => q.priority);
          queue.push(item);
          // While hidden, never advance unseen: the pending
          // advance fires shortly after return instead.
          if (elapsed >= 900 && !paused) advance();
          else schedule(Math.max(0, 900 - elapsed));
          return true;
        }
        const highQueued = queue.filter((q) => q.priority);
        if (highQueued.length >= 4) {
          const oldest = queue.findIndex((q) => q.priority);
          if (oldest >= 0) queue.splice(oldest, 1);
        }
        const normalIdx = queue.findIndex((q) => !q.priority);
        if (normalIdx >= 0) queue.splice(normalIdx, 0, item);
        else queue.push(item);
        return true;
      }
      // Ordinary toast: never interrupt an important one. Keep only
      // one trailing ordinary message behind the important queue,
      // coalescing rapid combat loot/kill bursts into that slot.
      if (current.priority || queue.some((q) => q.priority)) {
        const trailingIdx = queue.findIndex((q) => !q.priority);
        if (trailingIdx >= 0) {
          const mergedQueued = mergeCombatToast(queue[trailingIdx], item);
          queue = queue.filter((q) => q.priority);
          queue.push(mergedQueued || item);
        } else {
          queue = queue.filter((q) => q.priority);
          queue.push(item);
        }
        return true;
      }
      // Cycle 330: coalesce/replace rapid ordinary combat toasts so
      // overlapping kill/loot bursts stay a single brief notification.
      if (current.combat && item.combat) {
        const merged = mergeCombatToast(current, item);
        if (merged) {
          queue = [];
          display(merged);
          return true;
        }
        if (current.kind === 'pet') {
          queue = [];
          display(item);
          return true;
        }
        if (elapsed >= 450) {
          queue = [];
          display(item);
          return true;
        }
        const pending = queue[0];
        const mergedPending = pending ? mergeCombatToast(pending, item) : null;
        queue = [mergedPending || item];
        schedule(450 - elapsed);
        return true;
      }
      if (elapsed >= 1100) { display(item); return true; }
      queue = [item];
      schedule(1100 - elapsed);
      return true;
    }
    return {
      enqueue,
      pause,
      resume,
      snapshot: () => ({
        current: current ? { msg: current.msg, dur: current.dur, priority: current.priority } : null,
        queue: queue.map((q) => ({ msg: q.msg, dur: q.dur, priority: q.priority })),
        paused
      })
    };
  }
  /*TOAST-QUEUE-CORE-END*/

  // Cycle 239: one-shot visible dwell for celebration surfaces
  // (level-up banner 1.9s, defeat share chip 15s). Their bare
  // setTimeout kept running while hidden, so a phone call right
  // after leveling up erased the banner unseen and the share
  // chip expired in the background -- cycle 238 froze the toast
  // clock, these two were left. Same freeze: remaining dwell
  // pauses on hide, resumes on return (600ms minimum readable
  // beat), starting while hidden gets the full dwell on return.
  function createVisibleDwellTimer(hooks) {
    const onExpire = hooks.onExpire;
    const setTimer = hooks.setTimer || setTimeout;
    const clearTimer = hooks.clearTimer || clearTimeout;
    const now = hooks.now || (() => performance.now());
    const minResumeMs = Math.max(0, Number(hooks.minResumeMs) || 600);
    let timer = null;
    let paused = !!hooks.startPaused;
    let pendingDelay = null;
    let scheduledAt = 0;
    let scheduledDelay = 0;
    function fire() { timer = null; pendingDelay = null; onExpire(); }
    function schedule(delayMs) {
      if (timer !== null) { clearTimer(timer); timer = null; }
      if (paused) { pendingDelay = Math.max(0, delayMs); return; }
      scheduledAt = now();
      scheduledDelay = Math.max(0, delayMs);
      timer = setTimer(fire, scheduledDelay);
    }
    return {
      start(delayMs) { schedule(delayMs); },
      cancel() {
        if (timer !== null) { clearTimer(timer); timer = null; }
        pendingDelay = null;
      },
      pause() {
        if (paused) return false;
        paused = true;
        if (timer !== null) {
          pendingDelay = toastRemainingMs(scheduledDelay, scheduledAt, now());
          clearTimer(timer);
          timer = null;
        }
        return true;
      },
      resume() {
        if (!paused) return false;
        paused = false;
        if (pendingDelay !== null) {
          const delay = Math.max(pendingDelay, minResumeMs);
          pendingDelay = null;
          schedule(delay);
        }
        return true;
      },
      snapshot: () => ({ paused, pendingDelay, running: timer !== null })
    };
  }
  const visibleDwellTimers = new Set();
  function registerVisibleDwellTimer(onExpire) {
    const dwell = createVisibleDwellTimer({
      onExpire,
      startPaused: typeof document !== 'undefined' && document.visibilityState === 'hidden'
    });
    visibleDwellTimers.add(dwell);
    return dwell;
  }
  // Cycle 489 (user feedback): parenthetical readings in toasts
  // (雪(ゆき)) render as yomigana ruby. Escape first, then convert
  // only the kanji(kana) pattern, so user text stays inert.
  const toastHtml = (msg) => String(msg == null ? '' : msg)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/([おご]?[一-龯㐀-䶿々ヶ][一-龯㐀-䶿々ヶぁ-んァ-ヶー]*?)\s*[(（]([ぁ-んァ-ヶー]+)[)）]/g,
      '<ruby>$1<rt>$2</rt></ruby>');
  const toastQueue = createToastQueue({
    show: (msg) => {
      toastBanner.innerHTML = toastHtml(msg);
      toastBanner.classList.remove('hidden');
    },
    hide: () => toastBanner.classList.add('hidden')
  });
  function showToast(msg, durMs, opts) {
    return toastQueue.enqueue(msg, durMs, toastPriority(msg, durMs, opts), opts);
  }
  // Cycle 238: freeze toast dwell while the page is hidden so
  // important lines survive a phone call / app switch. pageshow
  // re-syncs after a bfcache restore.
  function syncToastVisibility() {
    if (document.visibilityState === 'hidden') {
      toastQueue.pause();
      visibleDwellTimers.forEach((d) => d.pause());
    } else {
      toastQueue.resume();
      visibleDwellTimers.forEach((d) => d.resume());
    }
  }
  document.addEventListener('visibilitychange', syncToastVisibility);
  window.addEventListener('pagehide', () => { toastQueue.pause(); visibleDwellTimers.forEach((d) => d.pause()); });
  window.addEventListener('pageshow', syncToastVisibility);
  syncToastVisibility();

  function haptic(ms) {
    if (!controlsSettings.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* unsupported device */ }
  }


  // --- Cycle 56: photo / boss-clear share card ---
  // The renderer does not preserve its drawing buffer (that would
  // tax every frame), so capture requests wait for the next render
  // and copy the WebGL canvas synchronously in that same task.
  // Only the 3D scene is copied: HUD, markers and toasts never enter
  // the image. Cards are composed locally at 1200x630; nothing is
  // uploaded and sharing never changes rewards or learning records.
  const btnPhoto = document.getElementById('btn-photo');
  const defeatShareChip = document.getElementById('defeat-share-chip');
  const defeatShareLabel = document.getElementById('defeat-share-label');
  const photoDialog = document.getElementById('photo-dialog');
  const photoPreview = document.getElementById('photo-card-preview');
  const photoStatus = document.getElementById('photo-card-status');
  const btnPhotoShare = document.getElementById('btn-photo-share');
  const btnPhotoDownload = document.getElementById('btn-photo-download');
  const btnPhotoCopy = document.getElementById('btn-photo-copy');
  const pendingSceneCaptures = [];
  let currentPhotoCard = null;
  let currentPhotoObjectUrl = '';
  const defeatChipDwell = registerVisibleDwellTimer(() => {
    if (defeatShareChip) defeatShareChip.classList.add('hidden');
  });
  let photoCaptureBusy = false;
  // Cycle 647: capture sequence. A defeat card encodes async; without
  // ordering it could land after a newer card (or while a preview is
  // open) and silently replace currentPhotoCard, so Share/Download/
  // Copy acted on a different image than the one previewed/chipped.
  let photoCardSeq = 0;
  const nextPhotoCardSeq = () => ++photoCardSeq;

  /*PHOTO-CARD-START*/
  function photoCoverCrop(srcW, srcH, dstW, dstH, focalY) {
    const sw = Math.max(1, Number(srcW) || 1);
    const sh = Math.max(1, Number(srcH) || 1);
    const dw = Math.max(1, Number(dstW) || 1);
    const dh = Math.max(1, Number(dstH) || 1);
    const scale = Math.max(dw / sw, dh / sh);
    const cropW = Math.min(sw, dw / scale);
    const cropH = Math.min(sh, dh / scale);
    const fy = Math.max(0, Math.min(1, Number(focalY == null ? 0.42 : focalY)));
    return {
      sx: Math.max(0, (sw - cropW) / 2),
      sy: Math.max(0, Math.min(sh - cropH, sh * fy - cropH / 2)),
      sw: cropW,
      sh: cropH
    };
  }
  function cleanPhotoText(value, fallback, maxLen) {
    const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim();
    const out = text || fallback || '';
    if (Array.from(out).length <= maxLen) return out;
    // Cycle 255: truncate on a grapheme boundary, never mid-emoji.
    const clamp = window.KotobaMultiplayer && window.KotobaMultiplayer.core
      && window.KotobaMultiplayer.core.clampGraphemes;
    const cut = clamp ? clamp(out, Math.max(0, maxLen - 1))
      : Array.from(out).slice(0, Math.max(0, maxLen - 1)).join('');
    return cut + '…';
  }
  function normalizePhotoMeta(meta) {
    const m = meta || {};
    const kind = m.kind === 'defeat' ? 'defeat' : 'photo';
    return {
      kind,
      badge: cleanPhotoText(m.badge, kind === 'defeat' ? 'BOSS CLEAR' : 'SHIBUYA PHOTO', 24),
      headline: cleanPhotoText(m.headline, kind === 'defeat' ? '보스 격파!' : '시부야에서 한 컷', 42),
      subline: cleanPhotoText(m.subline, '3D 시부야에서 일본어 단어 수집 중', 64),
      stats: cleanPhotoText(m.stats, '', 72),
      dateLabel: cleanPhotoText(m.dateLabel, '', 24)
    };
  }
  function photoCardText(meta) {
    const m = normalizePhotoMeta(meta);
    const lines = [
      m.headline,
      m.subline
    ];
    if (m.stats) lines.push(m.stats);
    lines.push('3D 시부야를 돌아다니며 일본어 단어를 모으는 게임, 시부야 코토바');
    lines.push('https://haru83.github.io/shibuya-kotoba/');
    return lines.join('\n');
  }
  function photoFileName(meta, date) {
    const m = normalizePhotoMeta(meta);
    const d = date && typeof date.getFullYear === 'function' ? date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `shibuya-kotoba-${m.kind}-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.png`;
  }
  function photoCardApplyDecision(seq, currentSeq, previewOpen) {
    if (!(Number(seq) > 0) || Number(seq) !== Number(currentSeq)) return 'stale';
    return previewOpen ? 'preview-open' : 'apply';
  }
  /*PHOTO-CARD-END*/

  let renderCount = 0;
  let lastRenderAt = 0;
  let titleOrbitAngle = 0; // cycle 263: see titleOrbitStep
  function renderScene() {
    renderCount++;
    lastRenderAt = performance.now();
    renderer.render(scene, camera);
    if (!pendingSceneCaptures.length) return;
    const waiters = pendingSceneCaptures.splice(0, pendingSceneCaptures.length);
    let copy = null;
    let error = null;
    try {
      const src = renderer.domElement;
      const scale = Math.min(1, 1400 / Math.max(src.width || 1, src.height || 1));
      copy = document.createElement('canvas');
      copy.width = Math.max(1, Math.round((src.width || 1) * scale));
      copy.height = Math.max(1, Math.round((src.height || 1) * scale));
      const g = copy.getContext('2d');
      if (!g) throw new Error('2d canvas unavailable');
      g.drawImage(src, 0, 0, copy.width, copy.height);
    } catch (err) {
      error = err;
    }
    waiters.forEach((waiter) => {
      if (error) waiter.reject(error);
      else waiter.resolve(copy);
    });
  }
  function captureSceneCanvas() {
    return new Promise((resolve, reject) => {
      pendingSceneCaptures.push({ resolve, reject });
    });
  }
  function photoStatsLine() {
    const p = Study && Study.profile ? Study.profile : {};
    const parts = [`Lv.${Math.max(1, Number(p.level) || 1)}`];
    if (p.streakDays) parts.push(`연속 ${p.streakDays}일`);
    try {
      const vocab = Study && Study.db && Study.db.vocab;
      if (vocab && vocab.length && window.KotobaDaily && window.KotobaDaily.codexStats) {
        const codex = window.KotobaDaily.codexStats(vocab);
        parts.push(`도감 ${codex.owned}/${codex.total}`);
      }
    } catch (e) { /* stats are decorative */ }
    if (Number.isFinite(Number(p.purifiedPct))) {
      parts.push(`정화 ${Math.round(Number(p.purifiedPct))}%`);
    }
    return parts.join(' · ');
  }
  function photoLocationLabel() {
    if (state.mode === 'interior' && state.activeShop) {
      return state.activeShop.nameKo || state.activeShop.nameJa || '시부야 상점';
    }
    if (state.mode === 'dungeon') {
      return state.dungeonId === 'fushimi'
        ? `후시미 지하 회랑 ${state.dungeonFloor || 1}층`
        : (state.dungeonId === 'dotonbori'
          ? `도톤보리 지하 상가 ${state.dungeonFloor || 1}층`
          : (state.dungeonId === 'okinawa'
            ? `산호 동굴 ${state.dungeonFloor || 1}층`
            : (state.dungeonId === 'sapporo'
              ? `빙설 지하 회랑 ${state.dungeonFloor || 1}층`
              : (state.dungeonId === 'sumida'
                ? `스미다강 지하 수로 ${state.dungeonFloor || 1}층`
                : (state.dungeonId === 'meiji'
                  ? `메이지 숲 지하전 ${state.dungeonFloor || 1}층`
                  : `지하 미궁 ${state.dungeonFloor || 1}층`)))));
    }
    if (state.mode === 'world' && state.arena.active) return '스크램블 전투 아레나';
    const def = getZoneDef(state.mode);
    if (def && def.hud && def.hud.photoLabel) return def.hud.photoLabel;
    return '시부야 거리';
  }
  function photoMomentLabel() {
    // Cycle 191: single-char tokens (낮/밤/비/눈) cannot fragment-match
    // and 눈 would mistranslate as "Eyes", so label directly per locale.
    const en = window.KotobaI18n && window.KotobaI18n.locale === 'en';
    const time = currentTimeMode === 'night' ? (en ? 'Night' : '밤')
      : currentTimeMode === 'sunset' ? (en ? 'Sunset' : '노을') : (en ? 'Day' : '낮');
    const weather = currentWeather === 'rain' ? (en ? 'Rain' : '비')
      : currentWeather === 'snow' ? (en ? 'Snow' : '눈') : (en ? 'Clear' : '맑음');
    return `${time} · ${weather}`;
  }
  function photoDateLabel() {
    try {
      const en = window.KotobaI18n && window.KotobaI18n.locale === 'en';
      return new Date().toLocaleDateString(en ? 'en-US' : 'ko-KR', {
        timeZone: 'Asia/Seoul', year: 'numeric', month: 'long', day: 'numeric'
      });
    } catch (e) {
      return new Date().toISOString().slice(0, 10);
    }
  }
  function currentPhotoMeta() {
    return normalizePhotoMeta({
      kind: 'photo',
      badge: 'SHIBUYA PHOTO',
      headline: '시부야에서 한 컷',
      subline: `${photoLocationLabel()} · ${photoMomentLabel()}`,
      stats: photoStatsLine(),
      dateLabel: photoDateLabel()
    });
  }
  function defeatPhotoMeta(nameJa, nameKo, floor) {
    const name = [nameJa, nameKo && nameKo !== nameJa ? `(${nameKo})` : '']
      .filter(Boolean).join(' ');
    return normalizePhotoMeta({
      kind: 'defeat',
      badge: 'BOSS CLEAR',
      headline: `${name || '보스'} 격파!`,
      subline: floor ? `지하 미궁 ${floor}층 수호자 격파 · ${photoMomentLabel()}`
        : `시부야 해방 · ${photoMomentLabel()}`,
      stats: photoStatsLine(),
      dateLabel: photoDateLabel()
    });
  }
  function roundedRectPath(g, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    g.beginPath();
    g.moveTo(x + rr, y);
    g.lineTo(x + w - rr, y);
    g.quadraticCurveTo(x + w, y, x + w, y + rr);
    g.lineTo(x + w, y + h - rr);
    g.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    g.lineTo(x + rr, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - rr);
    g.lineTo(x, y + rr);
    g.quadraticCurveTo(x, y, x + rr, y);
    g.closePath();
  }
  function fitCanvasText(g, text, maxWidth, startSize, weight) {
    let size = startSize;
    while (size > 18) {
      g.font = `${weight || 900} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      if (g.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }
  function composePhotoCard(source, meta) {
    const m = normalizePhotoMeta(meta);
    const card = document.createElement('canvas');
    card.width = 1200;
    card.height = 630;
    const g = card.getContext('2d');
    if (!g) throw new Error('2d canvas unavailable');
    g.fillStyle = '#0b1026';
    g.fillRect(0, 0, card.width, card.height);
    const crop = photoCoverCrop(source.width, source.height, card.width, card.height, 0.42);
    g.drawImage(source, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, card.width, card.height);

    const shade = g.createLinearGradient(0, 250, 0, 630);
    shade.addColorStop(0, 'rgba(5,8,24,0)');
    shade.addColorStop(0.52, 'rgba(5,8,24,0.42)');
    shade.addColorStop(1, 'rgba(5,8,24,0.94)');
    g.fillStyle = shade;
    g.fillRect(0, 250, card.width, 380);
    g.strokeStyle = m.kind === 'defeat' ? '#e0aa3e' : '#5b9db8';
    g.lineWidth = 10;
    g.strokeRect(5, 5, card.width - 10, card.height - 10);

    g.textBaseline = 'alphabetic';
    g.font = '900 25px system-ui, -apple-system, "Segoe UI", sans-serif';
    const badgeW = Math.ceil(g.measureText(tKo(m.badge)).width) + 42;
    g.fillStyle = m.kind === 'defeat' ? '#e0aa3e' : '#d96c75';
    roundedRectPath(g, 44, 40, badgeW, 48, 24);
    g.fill();
    g.fillStyle = m.kind === 'defeat' ? '#231b18' : '#ffffff';
    g.fillText(tKo(m.badge), 65, 73);

    g.textAlign = 'right';
    g.font = '900 31px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(0,0,0,0.55)';
    g.shadowBlur = 10;
    g.fillText(tKo('시부야 코토바'), 1156, 72);
    g.shadowBlur = 0;
    g.textAlign = 'left';

    fitCanvasText(g, tKo(m.headline), 1050, 66, 900);
    g.fillStyle = '#ffffff';
    g.shadowColor = 'rgba(0,0,0,0.65)';
    g.shadowBlur = 14;
    g.fillText(tKo(m.headline), 48, 500);
    g.shadowBlur = 0;

    fitCanvasText(g, tKo(m.subline), 1050, 31, 800);
    g.fillStyle = '#c9f7ff';
    g.fillText(tKo(m.subline), 50, 545);

    if (m.stats) {
      g.font = '800 25px system-ui, -apple-system, "Segoe UI", sans-serif';
      const statsW = Math.ceil(g.measureText(tKo(m.stats)).width) + 36;
      g.fillStyle = 'rgba(5,8,24,0.72)';
      roundedRectPath(g, 48, 562, statsW, 42, 21);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.42)';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#ffffff';
      g.fillText(tKo(m.stats), 66, 591);
    }

    g.textAlign = 'right';
    g.font = '800 23px system-ui, -apple-system, "Segoe UI", sans-serif';
    g.fillStyle = '#ffffff';
    g.fillText('haru83.github.io/shibuya-kotoba', 1152, 591);
    if (m.dateLabel) {
      g.font = '700 21px system-ui, -apple-system, "Segoe UI", sans-serif';
      g.fillStyle = 'rgba(255,255,255,0.82)';
      g.fillText(m.dateLabel, 1152, 558);
    }
    g.textAlign = 'left';
    return card;
  }
  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (blob) resolve(blob);
          else reject(new Error('PNG encoding failed'));
        }, 'image/png');
        return;
      }
      try {
        const data = canvas.toDataURL('image/png');
        const bytes = atob(data.split(',')[1] || '');
        const arr = new Uint8Array(bytes.length);
        for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
        resolve(new Blob([arr], { type: 'image/png' }));
      } catch (err) {
        reject(err);
      }
    });
  }
  async function capturePhotoCard(meta) {
    const m = normalizePhotoMeta(meta || currentPhotoMeta());
    const source = await captureSceneCanvas();
    const canvas = composePhotoCard(source, m);
    const blob = await canvasToPngBlob(canvas);
    const fileName = photoFileName(m, new Date());
    const file = typeof File === 'function'
      ? new File([blob], fileName, { type: 'image/png' })
      : blob;
    if (!file.name) {
      try { Object.defineProperty(file, 'name', { value: fileName }); } catch (e) { /* download fallback names it */ }
    }
    return { meta: m, blob, file, fileName, text: photoCardText(m).split('\n').map((ln) => tKo(ln)).join('\n') };
  }
  function setPhotoStatus(message) {
    if (photoStatus) photoStatus.textContent = message;
  }
  function openPhotoPreview(card) {
    if (!card || !photoDialog || !photoPreview) return false;
    nextPhotoCardSeq(); // preview owns the slot; pending captures go stale
    currentPhotoCard = card;
    if (currentPhotoObjectUrl) URL.revokeObjectURL(currentPhotoObjectUrl);
    currentPhotoObjectUrl = URL.createObjectURL(card.blob);
    photoPreview.src = currentPhotoObjectUrl;
    photoPreview.alt = `${card.meta.headline} 공유 카드 미리보기`;
    setPhotoStatus(card.meta.kind === 'defeat'
      ? '격파 순간을 담은 카드예요. 이미지로 공유하거나 PNG로 저장할 수 있어요.'
      : 'HUD 없는 3D 장면으로 만든 1200×630 카드예요.');
    if (defeatShareChip) defeatShareChip.classList.add('hidden');
    defeatChipDwell.cancel();
    try {
      if (!photoDialog.open) photoDialog.showModal();
    } catch (e) {
      photoDialog.setAttribute('open', '');
    }
    const photoBody = photoDialog.querySelector('.photo-dialog-body');
    if (photoBody) photoBody.scrollTop = 0; // cycle 719: new surface, top
    return true;
  }
  async function openCurrentPhotoCard() {
    if (photoCaptureBusy || state.mode === 'title') return;
    const seq = nextPhotoCardSeq();
    photoCaptureBusy = true;
    if (btnPhoto) btnPhoto.disabled = true;
    try {
      const card = await capturePhotoCard(currentPhotoMeta());
      if (photoCardApplyDecision(seq, photoCardSeq, false) !== 'apply') return;
      openPhotoPreview(card);
      if (Sound.ui) Sound.ui();
    } catch (err) {
      console.warn('KotobaGame photo capture failed:', err);
      if (photoCardApplyDecision(seq, photoCardSeq, false) === 'apply') {
        showToast('사진 카드를 만들지 못했어요. 잠시 후 다시 시도해 주세요.', 3600);
      }
    } finally {
      photoCaptureBusy = false;
      if (btnPhoto) btnPhoto.disabled = false;
    }
  }
  function queueDefeatShare(meta) {
    // Capture on the next rendered frame, but never interrupt the
    // reward flow with a modal: a short-lived chip offers the card.
    const seq = nextPhotoCardSeq();
    capturePhotoCard(meta).then((card) => {
      if (photoCardApplyDecision(seq, photoCardSeq, !!(photoDialog && photoDialog.open)) !== 'apply') return;
      currentPhotoCard = card;
      if (!defeatShareChip || !defeatShareLabel) return;
      defeatShareLabel.textContent = `${card.meta.headline} 카드 공유하기`;
      defeatShareChip.classList.remove('hidden');
      defeatChipDwell.start(15000);
    }).catch((err) => {
      console.warn('KotobaGame defeat card capture failed:', err);
    });
  }
  if (btnPhoto) btnPhoto.addEventListener('click', openCurrentPhotoCard);
  if (defeatShareChip) {
    defeatShareChip.addEventListener('click', () => {
      if (currentPhotoCard) openPhotoPreview(currentPhotoCard);
    });
  }
  if (btnPhotoShare) {
    btnPhotoShare.addEventListener('click', async () => {
      const card = currentPhotoCard;
      if (!card) return;
      btnPhotoShare.disabled = true;
      try {
        if (window.KotobaDaily && window.KotobaDaily.shareFile) {
          const result = await window.KotobaDaily.shareFile(
            card.file, card.text, btnPhotoShare, card.meta.kind);
          if (currentPhotoCard === card) setPhotoStatus(result === 'shared' ? '공유했어요.'
            : result === 'busy' ? '이미 공유 중이에요. 공유 창을 닫은 뒤 다시 눌러 주세요.'
            : result === 'cancelled' ? '공유를 취소했어요. 카드는 그대로 남아 있어요.'
              : '이 브라우저에서는 파일 공유가 안 돼 PNG로 저장했어요.');
        } else {
          setPhotoStatus('공유 기능을 불러오지 못했어요. PNG 저장을 이용해 주세요.');
        }
      } finally {
        btnPhotoShare.disabled = false;
      }
    });
  }
  if (btnPhotoDownload) {
    btnPhotoDownload.addEventListener('click', () => {
      const card = currentPhotoCard;
      if (!card) return;
      if (window.KotobaDaily && window.KotobaDaily.downloadFile) {
        window.KotobaDaily.downloadFile(card.file, btnPhotoDownload);
      }
      setPhotoStatus('PNG 저장을 시작했어요.');
    });
  }
  if (btnPhotoCopy) {
    btnPhotoCopy.addEventListener('click', async () => {
      const card = currentPhotoCard;
      if (!card) return;
      try {
        await navigator.clipboard.writeText(card.text);
        if (currentPhotoCard === card) setPhotoStatus('공유 문구를 복사했어요.');
      } catch (e) {
        if (currentPhotoCard === card) setPhotoStatus('문구 복사에 실패했어요. 이미지 공유나 PNG 저장을 이용해 주세요.');
      }
    });
  }
  if (photoDialog) {
    photoDialog.addEventListener('close', () => {
      if (currentPhotoObjectUrl) {
        URL.revokeObjectURL(currentPhotoObjectUrl);
        currentPhotoObjectUrl = '';
      }
      if (photoPreview) photoPreview.removeAttribute('src');
    });
  }


  // --- New-word collect card (F-2): queued, 1.4s each, pentatonic pitch
  // ladder for consecutive pickups within a 3s window. ---
  const wordCardEl = document.getElementById('word-card');
  const wordCardQueue = [];
  let wordCardShowing = false;
  let collectStreak = 0;
  let collectStreakAt = 0;
  // Cycle 681: the card dwell was a bare setTimeout, so a phone
  // call / app switch right after collecting words drained the
  // whole queue (1.4s each) unseen -- the toast (238), level-up
  // banner and defeat chip (239) already freeze their dwell while
  // hidden; the word card was the remaining queued surface. Same
  // visible dwell: remaining time pauses on hide and resumes on
  // return, so each queued card still gets its readable beat.
  const wordCardDwell = registerVisibleDwellTimer(() => {
    if (wordCardEl) wordCardEl.classList.add('hidden');
    wordCardShowing = false;
    pumpWordCard();
  });
  function pumpWordCard() {
    if (wordCardShowing || !wordCardEl) return;
    const item = wordCardQueue.shift();
    if (!item) return;
    wordCardShowing = true;
    document.getElementById('word-card-word').textContent = item.word;
    document.getElementById('word-card-reading').textContent = item.reading || '';
    document.getElementById('word-card-meaning').textContent = item.meaning || '';
    wordCardEl.classList.remove('hidden');
    wordCardEl.style.animation = 'none';
    void wordCardEl.offsetWidth;
    wordCardEl.style.animation = '';
    const nowMs = performance.now();
    collectStreak = (nowMs - collectStreakAt < 3000) ? collectStreak + 1 : 0;
    collectStreakAt = nowMs;
    if (Sound.collect) Sound.collect(collectStreak);
    haptic(15);
    wordCardDwell.start(1400);
  }
  // Cycle 330: suppress the bottom #word-card popup during pet attack
  // impacts and while the pet's attack speech bubble is active in combat
  // so mobile screens are not stacked with speech bubble + word card +
  // combat toasts. Words still register silently into the FSRS deck;
  // dialogue, shop, and study word cards are unaffected.
  let petAttackImpactActive = false;
  function shouldSuppressWordCard(ctx) {
    if (!ctx) return false;
    if (ctx.mode === 'title') return true;
    if (ctx.mode === 'dialogue' || ctx.mode === 'interior') return false;
    if (ctx.petImpact) return true;
    const combatMode = ctx.mode === 'outskirts' || ctx.mode === 'dungeon'
      || ctx.mode === 'boss' || (ctx.mode === 'world' && ctx.hasEnemies);
    if (combatMode && ctx.petAttackBubble) return true;
    return false;
  }
  function isWordCardSuppressed() {
    return shouldSuppressWordCard({
      mode: state.mode,
      hasEnemies: !!(state.enemies && state.enemies.length > 0),
      petImpact: petAttackImpactActive,
      petAttackBubble: !!(window.ShibuyaPet && window.ShibuyaPet.isAttackBubbleActive
        && window.ShibuyaPet.isAttackBubbleActive())
    });
  }
  window.addEventListener('kotoba:new-word', (e) => {
    if (!e.detail) return;
    // Cycle 476: deck milestone celebration (rare; not suppressed
    // with the word card, queued only behind dialogs/phone).
    maybeCelebrateDeckMilestone(e.detail);
    if (isWordCardSuppressed()) return;
    if (wordCardQueue.length < 4) wordCardQueue.push(e.detail);
    pumpWordCard();
  });
  // Cycle 23: first kill of a species queues one codex line card.
  window.addEventListener('kotoba:mob-dex', (e) => {
    if (!e.detail || isWordCardSuppressed()) return;
    if (wordCardQueue.length < 4) {
      wordCardQueue.push({
        word: `몬스터 도감 등록 ${e.detail.found}/${e.detail.total}`,
        reading: e.detail.nameJa || '',
        meaning: e.detail.nameKo || ''
      });
    }
    pumpWordCard();
  });

  // Cycle 100: every world label (NPC/shop/mob/portal/stamp pills,
  // speech bubbles, floating text) anchors through projectToScreen
  // with translate(-50%,-100%), but visible only meant "in front of
  // the camera" — capture audit found pills half-clipped at the
  // screen edges (interior NPC names cut at left -66px / right
  // 440px on a 390px screen) and fully off-screen pills still
  // display:flex (outskirts 13/15 clipped, anchors up to x=993).
  // The anchor must now be inside the viewport to show at all, and
  // the returned point is clamped by the widest pill's half-width
  // (.world-marker max-width 52vw) so a pill near an edge slides
  // inward whole instead of clipping its text.
  function clampLabelPoint(x, y, vw, vh) {
    const insetX = Math.min(112, vw / 2);
    return {
      x: Math.max(insetX, Math.min(vw - insetX, x)),
      y: Math.max(40, Math.min(vh - 6, y)),
      visible: x >= 0 && x <= vw && y >= 0 && y <= vh
    };
  }

  function projectToScreen(vec3) {
    const v = vec3.clone().project(camera);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const p = clampLabelPoint(
      (v.x * 0.5 + 0.5) * vw,
      (-v.y * 0.5 + 0.5) * vh,
      vw,
      vh
    );
    p.visible = p.visible && v.z < 1;
    return p;
  }

  // Cycle 101: label declutter only existed in world mode (cycle 73
  // NPC/shop pills + stamp markers). Interior NPC names, outskirts
  // portal/landmark pills and dungeon mob pills had no overlap pass
  // at all — capture audit (390x844) found one overlapping pill pair
  // in every mode, including world onboarding orb vs stamp pill.
  // One central pass after the mode update: visible pills sorted by
  // priority (onboarding label first, then lower anchor = nearer to
  // the camera), a pill overlapping an already-placed one collapses
  // to its far dot. Only pills this pass collapsed are re-expanded
  // (non-world modules never toggle marker-far themselves; world
  // modules re-toggle every frame before this runs), with a small
  // hysteresis pad so boundary pairs do not flicker.
  function labelRectsClash(a, b, pad) {
    return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > pad
      && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > pad;
  }
  const declutteredLabels = new Set();
  const labelSizeCache = new WeakMap();
  function declutterWorldLabels() {
    const wasDecluttered = new Set(declutteredLabels);
    if (state.mode !== 'world') {
      for (const el of declutteredLabels) el.classList.remove('marker-far');
      declutteredLabels.clear();
    }
    const pills = [];
    document.querySelectorAll('.world-marker').forEach((el) => {
      if (el.style.display === 'none' || el.classList.contains('marker-far')) return;
      const ax = parseFloat(el.style.left);
      const ay = parseFloat(el.style.top);
      if (!Number.isFinite(ax) || !Number.isFinite(ay)) return;
      const text = el.textContent;
      let size = labelSizeCache.get(el);
      if (!size || size.text !== text) {
        size = { text, w: el.offsetWidth, h: el.offsetHeight };
        labelSizeCache.set(el, size);
      }
      if (!size.w) return;
      pills.push({
        el,
        rect: { x: ax - size.w / 2, y: ay - size.h, w: size.w, h: size.h },
        ay,
        prio: onboarding.labelEl === el ? 0 : 1,
        wasDecluttered: wasDecluttered.has(el)
      });
    });
    pills.sort((a, b) => a.prio - b.prio || b.ay - a.ay);
    const placed = [];
    for (const p of pills) {
      const pad = p.wasDecluttered ? -6 : 4;
      if (placed.some((q) => labelRectsClash(p.rect, q, pad))) {
        p.el.classList.add('marker-far');
        declutteredLabels.add(p.el);
      } else {
        declutteredLabels.delete(p.el);
        placed.push(p.rect);
      }
    }
  }

  let floatTextSlot = 0;
  function spawnFloatingText(worldPos, text, cls) {
    const p = projectToScreen(worldPos);
    if (!p.visible) return;
    // Cycle 14: slot offset/stagger so multi-hit numbers fan out instead
    // of stacking on one anchor; cap active DOM nodes (oldest first out).
    const slot = floatTextSlot++;
    const off = floatTextOffset(slot, (Math.random() - 0.5) * 14);
    const el = document.createElement('div');
    el.className = 'float-dmg ' + (cls || 'normal');
    el.textContent = text;
    el.style.left = (p.x + off.x) + 'px';
    el.style.top = (p.y + off.y) + 'px';
    el.style.setProperty('--float-dx', (((slot % 5) + 5) % 5 - 2) * 10 + 'px');
    fxLayer.appendChild(el);
    const actives = fxLayer.querySelectorAll('.float-dmg');
    for (let i = 0; i < actives.length - 24; i++) actives[i].remove();
    setTimeout(() => el.remove(), 920);
  }

  function spawnShockRing(pos, colorHex, maxScale) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.95, 24), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(pos);
    mesh.position.y = Math.max(0.25, pos.y);
    fxGroup.add(mesh);
    state.fxRings.push({ mesh, mat, life: 0.42, maxLife: 0.42, maxScale: maxScale || 4.5 });
  }

  // --- Shared hit-particle pool (A-3): one THREE.Points, fixed 600 slots,
  // ring-buffer reuse so combat never allocates per hit. ---
  const PARTICLE_MAX = 600;
  const pPos = new Float32Array(PARTICLE_MAX * 3);
  const pCol = new Float32Array(PARTICLE_MAX * 3);
  const pVel = new Float32Array(PARTICLE_MAX * 3);
  const pLife = new Float32Array(PARTICLE_MAX);
  const pMaxLife = new Float32Array(PARTICLE_MAX);
  const pBaseCol = new Float32Array(PARTICLE_MAX * 3);
  let pCursor = 0;
  for (let i = 0; i < PARTICLE_MAX; i++) pPos[i * 3 + 1] = -50;
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const particlePoints = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.17, vertexColors: true, transparent: true, opacity: 0.95,
    depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true
  }));
  particlePoints.frustumCulled = false;
  fxGroup.add(particlePoints);
  const _pColor = new THREE.Color();
  function spawnHitParticles(x, y, z, colorHex, count, speed) {
    _pColor.setHex(colorHex == null ? 0xffffff : colorHex);
    const n = count || 10;
    const spd = speed || 4.2;
    for (let k = 0; k < n; k++) {
      const i = pCursor;
      pCursor = (pCursor + 1) % PARTICLE_MAX;
      const a = Math.random() * Math.PI * 2;
      const up = 0.6 + Math.random() * 2.6;
      const radial = spd * (0.35 + Math.random() * 0.75);
      pPos[i * 3] = x; pPos[i * 3 + 1] = y; pPos[i * 3 + 2] = z;
      pVel[i * 3] = Math.cos(a) * radial;
      pVel[i * 3 + 1] = up;
      pVel[i * 3 + 2] = Math.sin(a) * radial;
      const mixW = Math.random() * 0.55;
      pBaseCol[i * 3] = _pColor.r + (1 - _pColor.r) * mixW;
      pBaseCol[i * 3 + 1] = _pColor.g + (1 - _pColor.g) * mixW;
      pBaseCol[i * 3 + 2] = _pColor.b + (1 - _pColor.b) * mixW;
      pMaxLife[i] = pLife[i] = 0.32 + Math.random() * 0.3;
    }
  }
  function updateHitParticles(dt) {
    let any = false;
    for (let i = 0; i < PARTICLE_MAX; i++) {
      if (pLife[i] <= 0) continue;
      any = true;
      pLife[i] -= dt;
      if (pLife[i] <= 0) { pPos[i * 3 + 1] = -50; pCol[i * 3] = pCol[i * 3 + 1] = pCol[i * 3 + 2] = 0; continue; }
      pVel[i * 3 + 1] -= 9.5 * dt;
      pPos[i * 3] += pVel[i * 3] * dt;
      pPos[i * 3 + 1] = Math.max(0.06, pPos[i * 3 + 1] + pVel[i * 3 + 1] * dt);
      pPos[i * 3 + 2] += pVel[i * 3 + 2] * dt;
      const f = pLife[i] / pMaxLife[i];
      pCol[i * 3] = pBaseCol[i * 3] * f;
      pCol[i * 3 + 1] = pBaseCol[i * 3 + 1] * f;
      pCol[i * 3 + 2] = pBaseCol[i * 3 + 2] * f;
    }
    if (any) {
      pGeo.attributes.position.needsUpdate = true;
      pGeo.attributes.color.needsUpdate = true;
    }
  }
  // Dungeon/outskirts death & break bursts reuse this pool.
  window.KotobaFx = {
    burst: spawnHitParticles,
    ring: (x, y, z, color, scale) => spawnShockRing(new THREE.Vector3(x, y, z), color, scale)
  };

  // Cycle 341: 00GameDevs VFX (MIT, game/js/vfx/, see CREDITS.md
  // there). Modules target three@0.187.0; compatibility with the
  // game's three@0.178.0 bundle was verified by symbol audit
  // (7 exports added to the bundle) + node runtime test. They load
  // lazily via dynamic import + importmap shim (single THREE copy)
  // and only on ougi unleash; any load failure leaves the existing
  // shock-ring/particle FX untouched. Skipped under reduced motion.
  const vfxActive = [];
  const vfxFactories = {};
  function spawnVfx(name, opts, place, meta) {
    if (isMotionReduced()) return;
    const start = (factory) => {
      try {
        const fx = factory(opts);
        if (!fx || !fx.group) return;
        if (meta) fx.__meta = meta;
        place(fx.group);
        fxGroup.add(fx.group);
        vfxActive.push(fx);
      } catch (e) { /* VFX is decorative; never break combat */ }
    };
    if (vfxFactories[name]) { start(vfxFactories[name]); return; }
    import('./js/vfx/' + name + '.js').then((mod) => {
      vfxFactories[name] = mod.default;
      start(mod.default);
    }).catch(() => { /* offline/old browser: keep legacy FX */ });
  }
  function updateVfx(dt) {
    for (let i = vfxActive.length - 1; i >= 0; i--) {
      const fx = vfxActive[i];
      try { fx.update(dt); } catch (e) { fx.finished = true; }
      if (fx.finished) {
        if (fx.group.parent) fx.group.parent.remove(fx.group);
        try { fx.dispose(); } catch (e) { /* already gone */ }
        vfxActive.splice(i, 1);
      }
    }
  }
  function spawnOugiVfx() {
    const px = state.player.x, pz = state.player.z, yaw = state.player.yaw;
    // Gold spell-indicator circle under the player (low load).
    spawnVfx('spell-indicator-circle',
      { color: '#e9b44c', size: 3.2, warningDuration: 1.2 },
      (g) => g.position.set(px, 0.06, pz));
    // Flame bolt along facing (module travels local -Z, 3.4s one-shot).
    spawnVfx('flame-magic-bolt', { size: 1, speed: 1.4 },
      (g) => { g.position.set(px, 1.2, pz); g.rotation.y = yaw + Math.PI; });
  }

  // Cycle 374: 00GameDevs VFX wider application (user feedback).
  // Low-load small modules only: watercolor-rose (heal/celebration),
  // celestial-arrow-rain (level-up / boss defeat), ice-pillar-skill
  // (ice ougi), spell-indicator-sector (boss telegraph). Same lazy
  // load + reduced-motion skip + failure fallback as cycle 341.
  function spawnCelebrationVfx(kind) {
    const px = state.player.x, pz = state.player.z, yaw = state.player.yaw;
    if (kind === 'levelup' || kind === 'boss') {
      spawnVfx('celestial-arrow-rain', { size: 1, speed: 1 },
        (g) => g.position.set(px, 0.1, pz));
      spawnVfx('watercolor-rose', { color: '#e9b44c', size: 1.2, speed: 1 },
        (g) => g.position.set(px, 0.4, pz));
    } else if (kind === 'heal' || kind === 'quest' || kind === 'omikuji') {
      spawnVfx('watercolor-rose', { color: kind === 'heal' ? '#7fd08c' : '#ff8fab', size: 1, speed: 1 },
        (g) => g.position.set(px, 0.4, pz));
    } else if (kind === 'ice') {
      spawnVfx('ice-pillar-skill', { size: 1, speed: 1 },
        (g) => { g.position.set(px + Math.sin(yaw) * 3.2, 0.05, pz + Math.cos(yaw) * 3.2); });
    } else if (kind === 'telegraph') {
      spawnVfx('spell-indicator-sector', { color: '#ff4d4d', size: 3, length: 7, width: 3.4, warningDuration: 1.0 },
        (g) => { g.position.set(px, 0.06, pz); g.rotation.y = yaw; });
    }
  }

  // Cycle 383: dungeon entry / stairs / elevator transition VFX.
  // Reuses the vendored low-load 00GameDevs modules; the pure plan
  // keeps entry, stair descent, elevator arrival and boss floors
  // visually distinct without adding downloads or GPU-heavy effects.
  function dungeonTransitionVfxPlan(opts) {
    const o = opts || {};
    const floor = Math.max(1, Math.floor(Number(o.floor) || 1));
    const kind = o.viaElevator ? 'elevator'
      : (o.fromDungeon ? 'stairs' : 'entry');
    const accent = Number.isFinite(Number(o.accent))
      ? '#' + (Number(o.accent) >>> 0).toString(16).padStart(6, '0').slice(-6)
      : '#7dd3fc';
    return {
      kind,
      floor,
      color: o.isBossFloor ? '#ff4d4d' : accent,
      circleSize: o.isBossFloor ? 4.2 : (kind === 'entry' ? 3.6 : 3.1),
      warningDuration: kind === 'elevator' ? 0.9 : 1.15,
      rose: kind !== 'elevator' || !!o.isBossFloor,
      roseColor: o.isBossFloor ? '#ff8fab' : accent,
      sector: kind === 'elevator' || !!o.isBossFloor
    };
  }
  function spawnDungeonTransitionVfx(plan) {
    if (!plan) return;
    // Rapid stair/elevator hops replace the previous transition
    // effect instead of stacking several one-shots on mobile.
    for (let i = vfxActive.length - 1; i >= 0; i--) {
      const old = vfxActive[i];
      if (old.__meta !== 'dungeon-transition') continue;
      if (old.group && old.group.parent) old.group.parent.remove(old.group);
      try { old.dispose(); } catch (e) { /* already gone */ }
      vfxActive.splice(i, 1);
    }
    const px = state.player.x, pz = state.player.z, yaw = state.player.yaw;
    spawnVfx('spell-indicator-circle',
      { color: plan.color, size: plan.circleSize, warningDuration: plan.warningDuration },
      (g) => g.position.set(px, 0.07, pz), 'dungeon-transition');
    if (plan.sector) {
      spawnVfx('spell-indicator-sector',
        { color: plan.color, size: 2.6, length: 5.6, width: 2.8, warningDuration: plan.warningDuration },
        (g) => { g.position.set(px, 0.08, pz); g.rotation.y = yaw; }, 'dungeon-transition');
    }
    if (plan.rose) {
      spawnVfx('watercolor-rose',
        { color: plan.roseColor, size: plan.kind === 'entry' ? 0.9 : 0.75, speed: 1.15 },
        (g) => g.position.set(px, 0.35, pz), 'dungeon-transition');
    }
  }

  // Cycle 385: achievement-unlock VFX. achievements.js has always
  // dispatched kotoba:achievement, but nothing listened: a milestone
  // (33 kinds x 3 tiers, tier 3 unlocks a title) got only a toast,
  // unlike level-up/quest/boss moments (cycle 374). Reuse the vendored
  // low-load 00GameDevs modules; tier 3 / multi-unlock gets the full
  // arrow-rain celebration, lower tiers a circle + rose. Title-screen
  // unlocks stay toast-only (no player in frame yet).
  function achievementVfxPlan(detail, mode) {
    const d = detail || {};
    const items = Array.isArray(d.items) ? d.items : [];
    const count = Math.max(items.length, Math.floor(Number(d.count) || 0));
    const maxTier = items.reduce((m, it) => Math.max(m, Math.min(3, Math.floor(Number(it && it.tier) || 0))), 0);
    const titleUnlock = items.some((it) => !!(it && it.title));
    const grand = maxTier >= 3 || count >= 3;
    return {
      show: count > 0 && mode !== 'title',
      count,
      maxTier,
      titleUnlock,
      grand,
      bursts: count > 0 ? (grand ? 4 : (maxTier === 2 ? 3 : 2)) : 0,
      label: titleUnlock ? '칭호 획득!' : '업적 달성!',
      color: maxTier >= 3 ? '#e9b44c' : (maxTier === 2 ? '#c0c8d8' : '#cd7f32'),
      circleSize: maxTier >= 3 ? 4.0 : (maxTier === 2 ? 3.4 : 2.9),
      roseSize: maxTier >= 3 ? 1.25 : 1.0,
      arrowRain: maxTier >= 3 || count >= 3
    };
  }
  function spawnAchievementVfx(plan) {
    if (!plan || !plan.show) return;
    // Cycle 486: multi-burst + applause + haptic + floating label,
    // like every later celebration (was a single burst, no sound).
    spawnMomentVfx(plan, 'achievement');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'achievement-' + i), i * 380);
    }
    if (Sound.legacyTrio) Sound.legacyTrio('achievement', plan.grand);
    haptic(plan.grand ? [45, 40, 45, 40, 80] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.8, state.player.z), plan.label, 'crit');
  }
  window.addEventListener('kotoba:achievement', (e) => {
    spawnAchievementVfx(achievementVfxPlan(e && e.detail, state.mode));
  });

  // Cycle 386: landmark stamp VFX. First collection and daily revisit
  // photos only had legacy ring/particles, while other celebration
  // moments use vendored low-load 00GameDevs modules. Milestones and
  // completing the rally get arrow rain; already-today stays quiet.
  // Cycle 483: stamp-rally celebration upgrade. The rally (19 spots,
  // milestones at 5/10/15/19) still used a single VFX burst plus a
  // levelUp/reward blip, unlike quest/chest/boss moments (multi-burst
  // + applause + haptic + floating label). First stamp bursts twice,
  // a milestone three times, completing the rally is grand (4 bursts);
  // daily revisits stay a single small burst.
  /*STAMP-RALLY-VFX-CORE-START*/
  function stampVfxPlan(res) {
    const r = res || {};
    const count = Math.max(0, Math.floor(Number(r.count) || 0));
    const total = Math.max(0, Math.floor(Number(r.total) || 0));
    const complete = !!r.first && total > 0 && count >= total;
    const milestone = !!r.first && !!r.milestone;
    const show = !!r.ok && (!!r.first || (!!r.repeat && !r.alreadyToday));
    return {
      show,
      first: !!r.first,
      complete,
      milestone,
      grand: complete,
      label: complete ? '명소 도장 랠리 완성!'
        : (milestone ? '명소 도장 마일스톤!' : '명소 도장 수집!'),
      bursts: !show ? 0 : (complete ? 4 : (milestone ? 3 : (r.first ? 2 : 1))),
      color: complete || milestone ? '#e9b44c' : (r.first ? '#ff8fab' : '#7fd08c'),
      circleSize: complete ? 4.6 : (milestone ? 4.0 : (r.first ? 3.5 : 2.7)),
      roseSize: complete ? 1.45 : (milestone ? 1.2 : (r.first ? 1.05 : 0.8)),
      arrowRain: complete || milestone
    };
  }
  /*STAMP-RALLY-VFX-CORE-END*/
  function spawnStampVfx(plan, spot) {
    if (!plan || !plan.show || !spot) return;
    const atSpot = Object.assign({}, plan, { x: spot.x, z: spot.z });
    spawnMomentVfx(atSpot, 'landmark-stamp');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(atSpot, 'landmark-stamp-' + i), i * 380);
    }
    if (Sound.stampRally) Sound.stampRally(plan.complete, plan.milestone, plan.first);
    else Sound.reward();
    if (plan.first) {
      haptic(plan.grand ? [40, 40, 40, 40, 80] : [35, 30, 60]);
      spawnFloatingText(new THREE.Vector3(spot.x, 3.4, spot.z), plan.label, 'crit');
    }
  }

  // Cycle 387: daily-words completion VFX. Finishing today's 5 words
  // only changed panel text, unlike quest/achievement/stamp moments.
  // Perfect (all first-try) gets gold + arrow rain; a normal finish a
  // teal circle + rose. Title-screen finishes stay panel-only, and a
  // finish inside the daily dialog waits for the dialog to close so
  // the celebration is not hidden behind the modal.
  function dailyWordsVfxPlan(detail, mode) {
    const d = detail || {};
    const total = Math.max(0, Math.floor(Number(d.total) || 0));
    const score = Math.max(0, Math.min(total, Math.floor(Number(d.score) || 0)));
    const perfect = total > 0 && (!!d.perfect || score >= total);
    return {
      show: total > 0 && mode !== 'title',
      score, total, perfect,
      grand: perfect,
      bursts: total > 0 ? (perfect ? 4 : 3) : 0,
      label: perfect ? '오늘의 단어 퍼펙트!' : '오늘의 단어 완성!',
      color: perfect ? '#e9b44c' : '#2ec4b6',
      circleSize: perfect ? 4.0 : 3.2,
      roseSize: perfect ? 1.25 : 1.0,
      arrowRain: perfect
    };
  }
  function spawnDailyWordsVfx(plan) {
    if (!plan || !plan.show) return;
    // Cycle 486: multi-burst + applause + haptic + floating label.
    spawnMomentVfx(plan, 'daily-words');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'daily-words-' + i), i * 380);
    }
    if (Sound.legacyTrio) Sound.legacyTrio('daily', plan.grand);
    haptic(plan.grand ? [45, 40, 45, 40, 80] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.8, state.player.z), plan.label, 'crit');
  }
  let pendingDailyWordsVfx = null;
  let dailyWordsCloseBound = false;
  window.addEventListener('kotoba:daily-words-complete', (e) => {
    const plan = dailyWordsVfxPlan(e && e.detail, state.mode);
    if (!plan.show) return;
    const dlg = document.getElementById('daily-dialog');
    if (dlg && dlg.open) {
      pendingDailyWordsVfx = plan;
      if (!dailyWordsCloseBound) {
        dailyWordsCloseBound = true;
        dlg.addEventListener('close', () => {
          if (!pendingDailyWordsVfx) return;
          const queued = pendingDailyWordsVfx;
          pendingDailyWordsVfx = null;
          spawnDailyWordsVfx(queued);
        });
      }
      return;
    }
    spawnDailyWordsVfx(plan);
  });

  // Cycle 388: monster-dex first registration VFX. A first kill of a
  // species only queued a codex card, unlike stamp/achievement/daily
  // moments. Normal registration gets a violet circle + rose at the
  // player, every-5 milestone a bigger one, and completing the dex
  // gold + arrow rain. Title mode stays card-only; the card listener
  // above is untouched (its combat suppression must not hide this).
  function mobDexVfxPlan(detail, mode) {
    const d = detail || {};
    const total = Math.max(0, Math.floor(Number(d.total) || 0));
    const found = Math.max(0, Math.min(total, Math.floor(Number(d.found) || 0)));
    const complete = total > 0 && found >= total;
    const milestone = !complete && found > 0 && found % 5 === 0;
    return {
      show: total > 0 && found > 0 && mode !== 'title',
      found, total, complete, milestone,
      grand: complete,
      bursts: found > 0 ? (complete ? 4 : (milestone ? 3 : 2)) : 0,
      label: complete ? '몬스터 도감 완성!' : '몬스터 도감 등록!',
      color: complete ? '#e9b44c' : (milestone ? '#ff8fab' : '#b388ff'),
      circleSize: complete ? 4.2 : (milestone ? 3.8 : 3.2),
      roseSize: complete ? 1.3 : (milestone ? 1.15 : 1.0),
      arrowRain: complete
    };
  }
  function spawnMobDexVfx(plan) {
    if (!plan || !plan.show) return;
    // Cycle 486: multi-burst + applause + haptic + floating label.
    spawnMomentVfx(plan, 'mob-dex');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'mob-dex-' + i), i * 380);
    }
    if (Sound.legacyTrio) Sound.legacyTrio('dex', plan.grand);
    haptic(plan.grand ? [45, 40, 45, 40, 80] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.8, state.player.z), plan.label, 'crit');
  }
  window.addEventListener('kotoba:mob-dex', (e) => {
    spawnMobDexVfx(mobDexVfxPlan(e && e.detail, state.mode));
  });

  // Cycle 389: fast-travel route-opening VFX. Passing a ticket quiz
  // permanently opens one of the five village routes, but the moment
  // was only a sound + toast inside the lesson modal. Queue a
  // destination-coloured celebration and play it after the travel
  // overlay clears, so it is visible on arrival instead of hidden
  // behind the modal/transition. Sapporo is the final route, so it
  // also gets arrow rain. Walking access is unchanged: this only
  // celebrates the fast-travel unlock.
  function routeUnlockVfxPlan(zone) {
    const routes = {
      asakusa: { color: '#ff6b4a', transport: 'train', circleSize: 4.4, roseSize: 1.3, arrowRain: false },
      kyoto: { color: '#9b7ede', transport: 'shinkansen', circleSize: 4.7, roseSize: 1.4, arrowRain: false },
      osaka: { color: '#ffb020', transport: 'train', circleSize: 4.6, roseSize: 1.35, arrowRain: false },
      okinawa: { color: '#2ec4b6', transport: 'flight', circleSize: 4.8, roseSize: 1.45, arrowRain: false },
      sapporo: { color: '#7dd3fc', transport: 'flight', circleSize: 5.2, roseSize: 1.6, arrowRain: true }
    };
    const route = routes[zone];
    if (!route) return { show: false, zone: zone || null, arrowRain: false, bursts: 0 };
    // Cycle 453: permanent unlocks get the full celebration
    // (bursts + applause + haptic + floating label), like boss /
    // quest moments. Sapporo completes the network: grand.
    const grand = zone === 'sapporo';
    return { show: true, zone, ...route, grand, bursts: grand ? 4 : 3 };
  }
  let pendingRouteUnlockVfx = null;
  function queueRouteUnlockVfx(zone) {
    const plan = routeUnlockVfxPlan(zone);
    pendingRouteUnlockVfx = plan.show ? plan : null;
    return pendingRouteUnlockVfx;
  }
  function spawnRouteUnlockBurst(plan, meta) {
    for (let i = vfxActive.length - 1; i >= 0; i--) {
      const old = vfxActive[i];
      if (old.__meta !== meta) continue;
      if (old.group && old.group.parent) old.group.parent.remove(old.group);
      try { old.dispose(); } catch (e) { /* already gone */ }
      vfxActive.splice(i, 1);
    }
    const px = state.player.x, pz = state.player.z, yaw = state.player.yaw;
    spawnVfx('spell-indicator-circle',
      { color: plan.color, size: plan.circleSize, warningDuration: 1.15 },
      (g) => g.position.set(px, 0.07, pz), meta);
    spawnVfx('spell-indicator-sector',
      { color: plan.color, size: 2.8, length: 6.2, width: 3.0, warningDuration: 1.15 },
      (g) => { g.position.set(px, 0.08, pz); g.rotation.y = yaw; }, meta);
    spawnVfx('watercolor-rose',
      { color: plan.color, size: plan.roseSize, speed: 1 },
      (g) => g.position.set(px, 0.4, pz), meta);
    if (plan.arrowRain) {
      spawnVfx('celestial-arrow-rain', { size: 1, speed: 1 },
        (g) => g.position.set(px, 0.1, pz), meta);
    }
  }
  function spawnRouteUnlockVfx(plan) {
    if (!plan || !plan.show) return;
    spawnRouteUnlockBurst(plan, 'route-unlock');
    for (let i = 1; i < (plan.bursts || 1); i++) {
      setTimeout(() => spawnRouteUnlockBurst(plan, 'route-unlock-' + i), i * 380);
    }
    if (Sound.unlockCelebration) Sound.unlockCelebration('route', plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.grand ? '전 노선 개통!' : '노선 개통!', 'crit');
  }
  function takePendingRouteUnlockVfx() {
    const plan = pendingRouteUnlockVfx;
    pendingRouteUnlockVfx = null;
    spawnRouteUnlockVfx(plan);
  }

  // Cycle 390: elevator permanent-unlock VFX. Breaking an elevator
  // seal (3-question quiz) permanently opens a dungeon shortcut, but
  // the moment was only a pad recolour + toast, unlike route opening
  // (cycle 389). The quiz dialog closes before onSuccess, so the
  // celebration can play immediately at the pad. Each dungeon gets
  // its theme colour; unlocking the deepest elevator also gets
  // arrow rain. Floor 1 / non-elevator floors stay quiet.
  function elevatorUnlockVfxPlan(dungeonId, floor) {
    const dungeons = {
      shibuya: { color: '#ffd700', floors: [1, 5, 10, 15, 20] },
      fushimi: { color: '#f59e0b', floors: [1, 5, 10, 15] },
      dotonbori: { color: '#ff4d8d', floors: [1, 5, 10, 15] },
      okinawa: { color: '#2ec4b6', floors: [1, 4, 8, 12] },
      sapporo: { color: '#7dd3fc', floors: [1, 5, 10, 15] },
      sumida: { color: '#38bdf8', floors: [1, 5, 10] },
      meiji: { color: '#7de8a8', floors: [1, 5, 10] }
    };
    const dungeon = dungeons[dungeonId];
    const f = Math.floor(Number(floor) || 0);
    if (!dungeon || f <= 1 || !dungeon.floors.includes(f)) {
      return { show: false, dungeonId: dungeonId || null, floor: f, arrowRain: false, bursts: 0 };
    }
    const deepest = f === dungeon.floors[dungeon.floors.length - 1];
    return {
      show: true, dungeonId, floor: f, deepest, grand: deepest,
      color: deepest ? '#e9b44c' : dungeon.color,
      circleSize: deepest ? 5.2 : 4.4,
      roseSize: deepest ? 1.6 : 1.3,
      arrowRain: deepest,
      bursts: deepest ? 4 : 3
    };
  }
  function spawnElevatorUnlockBurst(plan, meta) {
    for (let i = vfxActive.length - 1; i >= 0; i--) {
      const old = vfxActive[i];
      if (old.__meta !== meta) continue;
      if (old.group && old.group.parent) old.group.parent.remove(old.group);
      try { old.dispose(); } catch (e) { /* already gone */ }
      vfxActive.splice(i, 1);
    }
    const px = state.player.x, pz = state.player.z, yaw = state.player.yaw;
    spawnVfx('spell-indicator-circle',
      { color: plan.color, size: plan.circleSize, warningDuration: 1.15 },
      (g) => g.position.set(px, 0.07, pz), meta);
    spawnVfx('spell-indicator-sector',
      { color: plan.color, size: 2.8, length: 6.2, width: 3.0, warningDuration: 1.15 },
      (g) => { g.position.set(px, 0.08, pz); g.rotation.y = yaw; }, meta);
    spawnVfx('watercolor-rose',
      { color: plan.color, size: plan.roseSize, speed: 1 },
      (g) => g.position.set(px, 0.4, pz), meta);
    if (plan.arrowRain) {
      spawnVfx('celestial-arrow-rain', { size: 1, speed: 1 },
        (g) => g.position.set(px, 0.1, pz), meta);
    }
  }
  function spawnElevatorUnlockVfx(plan) {
    if (!plan || !plan.show) return;
    spawnElevatorUnlockBurst(plan, 'elevator-unlock');
    for (let i = 1; i < (plan.bursts || 1); i++) {
      setTimeout(() => spawnElevatorUnlockBurst(plan, 'elevator-unlock-' + i), i * 380);
    }
    if (Sound.unlockCelebration) Sound.unlockCelebration('elevator', plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.grand ? '최심 엘리베이터 해금!' : '엘리베이터 해금!', 'crit');
  }

  // Cycle 393: regular-customer level-up + purification tier VFX.
  // Both moments were toast-only (regular Lv.1-3 from shop props,
  // purification tiers after 100%), unlike achievement/stamp/dex
  // celebrations. Warm rose for regulars (max Lv.3 gets arrow rain),
  // teal for purification (tier 5+ gold + arrow rain). Previous
  // effect of the same kind is replaced, never stacked.
  function regularVfxPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv < 1 || lv > 3) return { show: false, level: lv, arrowRain: false, bursts: 0 };
    const maxed = lv === 3;
    return {
      show: true, level: lv, maxed, grand: maxed,
      color: maxed ? '#e9b44c' : '#ff8fab',
      circleSize: maxed ? 5.2 : 4.2 + lv * 0.35,
      roseSize: maxed ? 1.7 : 1.25 + lv * 0.12,
      arrowRain: maxed,
      bursts: maxed ? 4 : 2
    };
  }
  function purificationVfxPlan(tier) {
    const t = Math.floor(Number(tier) || 0);
    if (t < 1) return { show: false, tier: t, arrowRain: false, bursts: 0 };
    const grand = t >= 5;
    return {
      show: true, tier: t, grand,
      color: grand ? '#e9b44c' : '#2ec4b6',
      circleSize: grand ? 5.8 : Math.min(5.2, 4.4 + t * 0.2),
      roseSize: grand ? 1.9 : Math.min(1.65, 1.35 + t * 0.06),
      arrowRain: grand,
      bursts: grand ? 4 : 3
    };
  }
  function spawnMomentVfx(plan, meta) {
    if (!plan || !plan.show) return;
    for (let i = vfxActive.length - 1; i >= 0; i--) {
      const old = vfxActive[i];
      if (old.__meta !== meta) continue;
      if (old.group && old.group.parent) old.group.parent.remove(old.group);
      try { old.dispose(); } catch (e) { /* already gone */ }
      vfxActive.splice(i, 1);
    }
    const px = typeof plan.x === 'number' ? plan.x : state.player.x;
    const pz = typeof plan.z === 'number' ? plan.z : state.player.z;
    spawnVfx('spell-indicator-circle',
      { color: plan.color, size: plan.circleSize, warningDuration: 1.15 },
      (g) => g.position.set(px, 0.07, pz), meta);
    spawnVfx('watercolor-rose',
      { color: plan.color, size: plan.roseSize, speed: 1 },
      (g) => g.position.set(px, 0.4, pz), meta);
    if (plan.arrowRain) {
      spawnVfx('celestial-arrow-rain', { size: 1, speed: 1 },
        (g) => g.position.set(px, 0.1, pz), meta);
    }
  }
  // Cycle 485: regular-customer and purification-tier moments were
  // left as one small burst + levelUp blip from cycle 393, weaker
  // than every later celebration. Scale bursts, applause, haptic,
  // and floating labels with the milestone.
  function spawnRegularVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'regular-level');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'regular-level-' + i), i * 380);
    }
    if (Sound.legacyMoment) Sound.legacyMoment('regular', plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [35, 45, 35] : [25, 35, 25]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '단골 레벨 업!', 'crit');
  }
  /*PLAYER-LEVELUP-VFX-CORE-START*/
  function playerLevelUpVfxPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv < 2) return { show: false, level: lv, arrowRain: false, bursts: 0 };
    const decade = lv % 10 === 0;
    const half = lv % 5 === 0;
    return {
      show: true, level: lv, decade, grand: decade,
      color: decade ? '#e9b44c' : (half ? '#f4c95d' : '#ffd166'),
      circleSize: decade ? 6.2 : (half ? 5.4 : 4.8),
      roseSize: decade ? 2.0 : (half ? 1.8 : 1.6),
      arrowRain: half,
      bursts: decade ? 4 : (half ? 3 : 2)
    };
  }
  /*PLAYER-LEVELUP-VFX-CORE-END*/
  // Cycle 442: player level-up is the core reward moment but only had
  // banner + pooled particles + the plain levelUp blip, weaker than
  // pet bond (441) / combo (440). Gold moment VFX bursts scale with
  // level; every 5th level adds arrow rain, every 10th is grand.
  function spawnPlayerLevelUpVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'player-levelup');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'player-levelup-' + i), i * 380);
    }
    if (Sound.playerLevelUp) Sound.playerLevelUp(plan.level); else Sound.levelUp();
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '레벨 업!', 'crit');
  }
  /*PET-BOND-VFX-CORE-START*/
  function petBondVfxPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv < 2 || lv > 6) return { show: false, level: lv, arrowRain: false, bursts: 0 };
    const maxed = lv === 6;
    return {
      show: true, level: lv, maxed, grand: maxed || lv >= 5,
      color: maxed ? '#e9b44c' : ['#ffb3c6', '#ff8fab', '#fb6f92', '#f06292'][lv - 2],
      circleSize: 4.4 + lv * 0.45,
      roseSize: 1.3 + lv * 0.16,
      arrowRain: lv >= 5,
      bursts: maxed ? 4 : (lv >= 5 ? 3 : 2)
    };
  }
  /*PET-BOND-VFX-CORE-END*/
  // Cycle 441: pet-bond level-up had banner + pooled particles +
  // levelUp blip only, unlike NPC affinity (cycle 394) which got
  // moment VFX. Heart pink deepens per level; Lv.5+ arrow rain,
  // max Lv.6 '언령 파트너' gold grand. Bursts play at the pet.
  function spawnPetBondVfx(plan) {
    if (!plan || !plan.show) return;
    if (petPos) { plan.x = petPos.x; plan.z = petPos.z; }
    spawnMomentVfx(plan, 'pet-bond');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'pet-bond-' + i), i * 380);
    }
    if (Sound.petBond) Sound.petBond(plan.level); else Sound.levelUp();
  }

  function spawnPurificationVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'purification-tier');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'purification-tier-' + i), i * 380);
    }
    if (Sound.legacyMoment) Sound.legacyMoment('purification', plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [40, 50, 40] : [30, 40, 30]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '정화 단계 달성!', 'crit');
  }

  // Cycle 394: shop-representative affinity level-up VFX. Levels
  // 1-4 (thresholds 5/15/30/50) were toast/sound only on every path
  // (talk, regular prop, menu completion, quest). Heart pink that
  // deepens per level; max Lv.4 '시부야 가족' gets gold + arrow rain.
  function affinityVfxPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv < 1 || lv > 4) return { show: false, level: lv, arrowRain: false };
    const maxed = lv === 4;
    return {
      show: true, level: lv, maxed,
      color: maxed ? '#e9b44c' : ['#ffb3c6', '#ff8fab', '#fb6f92'][lv - 1],
      circleSize: 3.1 + lv * 0.35,
      roseSize: 0.9 + lv * 0.13,
      arrowRain: maxed
    };
  }
  function spawnAffinityVfx(plan) { spawnMomentVfx(plan, 'affinity-level'); }
  window.addEventListener('kotoba:affinity', (e) => {
    const d = e && e.detail;
    if (!d || !d.leveledUp) return;
    spawnAffinityVfx(affinityVfxPlan(d.level));
  });

  // Cycle 569 (modal-close audit): queued celebrations flushed on
  // the FIRST closing layer, not the last. A lesson opened from the
  // phone learn tab stacks the encounter dialog over the phone
  // sheet, so closing the lesson played the diary/codex/deck/quest
  // celebration (VFX + applause + floating label) behind the still
  // open phone -- heard, never seen, and gone by phone close. Every
  // flush now defers while any native dialog or the phone remains
  // open; flushAllQueuedVfx runs on phone close and (deferred a
  // tick, so close handlers that restore mode/HUD or open the next
  // layer run first) on any native dialog close.
  /*MODAL-FLUSH-CORE-START*/
  function queuedVfxFlushDecision(flags) {
    const f = flags || {};
    return (f.dialogOpen || f.phoneOpen) ? 'defer' : 'flush';
  }
  /*MODAL-FLUSH-CORE-END*/
  function celebrationModalOpen() {
    return queuedVfxFlushDecision({
      dialogOpen: !!document.querySelector('dialog[open]'),
      phoneOpen: !!(phoneModal && !phoneModal.classList.contains('hidden'))
    }) === 'defer';
  }
  function flushAllQueuedVfx() {
    flushRewardClaimVfx();
    flushSocialVfx();
    flushNgPlusVfx();
    flushStreakVfx();
    flushMenuCompleteVfx();
    flushQuestCompleteVfx();
    flushQuestAcceptVfx();
    flushMetaPurchaseVfx();
    flushReviewSessionVfx();
    flushWeaponForgedVfx();
    flushGearAcquiredVfx();
    flushItemCraftedVfx();
    flushMealBuffVfx();
    flushOmikujiDrawVfx();
    flushEmaHungVfx();
    flushCodexQuizVfx();
    flushSilhouetteDiscoveryVfx();
    flushDeckMilestoneVfx();
    flushDiaryCompleteVfx();
    flushBeginnerTrackCompleteVfx();
    flushVendingWordsCompleteVfx();
    flushTimeWordVfx();
    flushConsumableVfx();
    flushLevelTestVfx();
    flushStreakProtectionVfx();
    flushDungeonRewardVfx();
  }
  document.addEventListener('close', (e) => {
    if (e.target && e.target.tagName === 'DIALOG') {
      setTimeout(flushAllQueuedVfx, 0);
    }
  }, true);

  // Cycle 397: daily-quest reward claim + weekly-goal VFX. Both
  // claims live in the phone plan tab and were toast/sound only,
  // unlike quest/achievement/stamp moments. The effect queues while
  // the phone modal is open and plays at the player on closePhone,
  // so the modal never hides it. Weekly goal (once a week) gets
  // gold + arrow rain; daily claims scale with count (3+ grand).
  function rewardClaimVfxPlan(detail) {
    const d = detail || {};
    if (d.kind === 'weekly-goal') {
      return { show: true, kind: d.kind, grand: true, color: '#e9b44c',
        circleSize: 4.4, roseSize: 1.35, arrowRain: true };
    }
    if (d.kind !== 'daily-quests') return { show: false, arrowRain: false };
    const count = Math.max(0, Math.floor(Number(d.count) || 0));
    if (count < 1) return { show: false, arrowRain: false };
    const grand = count >= 3;
    return { show: true, kind: d.kind, count, grand,
      color: grand ? '#e9b44c' : '#4cc9f0',
      circleSize: Math.min(4.4, 3.3 + count * 0.3),
      roseSize: Math.min(1.35, 1.0 + count * 0.1),
      arrowRain: grand };
  }
  let pendingRewardClaimVfx = null;
  function spawnRewardClaimVfx(plan) { spawnMomentVfx(plan, 'reward-claim'); }
  window.addEventListener('kotoba:reward-claim', (e) => {
    const plan = rewardClaimVfxPlan(e && e.detail);
    if (!plan.show) return;
    if (phoneModal && !phoneModal.classList.contains('hidden')) {
      pendingRewardClaimVfx = plan;
      return;
    }
    spawnRewardClaimVfx(plan);
  });
  function flushRewardClaimVfx() {
    if (!pendingRewardClaimVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingRewardClaimVfx;
    pendingRewardClaimVfx = null;
    spawnRewardClaimVfx(queued);
  }

  /*SOCIAL-VFX-CORE-START*/
  function socialVfxPlan(detail) {
    const d = detail || {};
    const themes = {
      'board-post': { color: '#4dabf7', label: '게시판에 올렸어요!' },
      'board-answer': { color: '#9775fa', label: '답변을 남겼어요!' },
      'board-accept': { color: '#51cf66', label: '답변 채택!' },
      'diary-share': { color: '#ff8fab', label: '일기 공유 완료!' },
      'diary-comment': { color: '#ffa94d', label: '댓글을 남겼어요!' }
    };
    const theme = themes[d.kind];
    if (!theme) return { show: false, arrowRain: false, bursts: 0 };
    return { show: true, kind: d.kind, color: theme.color, label: theme.label,
      circleSize: 4.4, roseSize: 1.4, arrowRain: false, bursts: 2 };
  }
  /*SOCIAL-VFX-CORE-END*/
  // Cycle 398/481: social-moment VFX. Accept/share had a single quiet
  // burst; posting a board question, answering, and commenting on a
  // diary had toast/no feedback at all. All five contribution paths
  // now queue inside the phone modal and celebrate at the player on
  // closePhone: themed bursts, message-pop applause, haptic, label.
  // No arrow rain (routine social actions, not milestones).
  let pendingSocialVfx = null;
  function spawnSocialVfx(plan) {
    spawnMomentVfx(plan, 'social-moment');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'social-moment-' + i), i * 380);
    }
    if (Sound.socialMoment) Sound.socialMoment(plan.kind); else Sound.reward();
    haptic([35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.label, 'crit');
  }
  window.addEventListener('kotoba:social-moment', (e) => {
    const plan = socialVfxPlan(e && e.detail);
    if (!plan.show) return;
    if (phoneModal && !phoneModal.classList.contains('hidden')) {
      pendingSocialVfx = plan;
      return;
    }
    spawnSocialVfx(plan);
  });
  function flushSocialVfx() {
    if (!pendingSocialVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingSocialVfx;
    pendingSocialVfx = null;
    spawnSocialVfx(queued);
  }

  // Cycle 399: NG+ start VFX. Starting a new run (after the ending)
  // was toast/sound only inside the RPG dialog, despite being the
  // rarest milestone in the game. Gold circle + rose + arrow rain,
  // slightly larger each cycle (capped); queues while the RPG dialog
  // or phone modal is open and plays at the player on close.
  function ngPlusVfxPlan(detail) {
    const cycle = Math.floor(Number(detail && detail.cycle) || 0);
    if (cycle < 1) return { show: false, cycle, arrowRain: false };
    return {
      show: true, cycle, grand: true, color: '#e9b44c',
      circleSize: Math.min(4.4, 4.0 + cycle * 0.2),
      roseSize: Math.min(1.35, 1.2 + cycle * 0.05),
      arrowRain: true
    };
  }
  let pendingNgPlusVfx = null;
  function spawnNgPlusVfx(plan) { spawnMomentVfx(plan, 'ngplus-start'); }
  function flushNgPlusVfx() {
    if (!pendingNgPlusVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingNgPlusVfx;
    pendingNgPlusVfx = null;
    spawnNgPlusVfx(queued);
  }
  window.addEventListener('kotoba:ngplus-start', (e) => {
    const plan = ngPlusVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.getElementById('rpg-dialog');
    const modalOpen = (dlg && dlg.open)
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingNgPlusVfx = plan;
      if (dlg && !dlg.__ngPlusVfxHook) {
        dlg.__ngPlusVfxHook = true;
        dlg.addEventListener('close', flushNgPlusVfx);
      }
      return;
    }
    spawnNgPlusVfx(plan);
  });

  // Cycle 401: streak milestone VFX. The daily streak increment
  // was silent, so 7/30/100-day milestones passed unnoticed unlike
  // every other celebration moment. Flame orange deepening per
  // milestone; 30+ days is grand (gold + arrow rain). Study often
  // happens inside the phone modal or a dialog, so queue and play
  // at the player on close (same pattern as reward claims).
  function streakVfxPlan(detail) {
    const days = Math.floor(Number(detail && detail.days) || 0);
    const milestones = [3, 7, 14, 30, 50, 100, 200, 365];
    const idx = milestones.indexOf(days);
    if (idx < 0 && !(days > 365 && days % 100 === 0)) {
      return { show: false, days, arrowRain: false };
    }
    const grand = days >= 30;
    const step = idx >= 0 ? idx : milestones.length;
    return {
      show: true, days, grand,
      color: grand ? '#e9b44c' : ['#ffb703', '#fb8500', '#f3722c'][Math.min(2, step)],
      circleSize: Math.min(4.4, 3.3 + step * 0.18),
      roseSize: Math.min(1.35, 1.0 + step * 0.06),
      arrowRain: grand
    };
  }
  let pendingStreakVfx = null;
  function spawnStreakVfx(plan) { spawnMomentVfx(plan, 'streak-milestone'); }
  function flushStreakVfx() {
    if (!pendingStreakVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingStreakVfx;
    pendingStreakVfx = null;
    spawnStreakVfx(queued);
  }
  window.addEventListener('kotoba:streak-milestone', (e) => {
    const plan = streakVfxPlan(e && e.detail);
    if (!plan.show) return;
    showToast(`연속 학습 ${plan.days}일 달성!`);
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingStreakVfx = plan;
      if (dlg && !dlg.__streakVfxHook) {
        dlg.__streakVfxHook = true;
        dlg.addEventListener('close', flushStreakVfx);
      }
      return;
    }
    spawnStreakVfx(plan);
  });

  // Cycle 402: shop menu completion VFX. Collecting all 12 menu
  // words at a shop (one-time ¥500 + XP) was toast/sound only inside
  // the board dialog, unlike stamp/dex/affinity celebrations. Warm
  // amber deepening per completed shop; every 5th shop (5/10/15 of
  // 15) is grand (gold + arrow rain). Queues while a dialog or the
  // phone modal is open and plays at the player on close.
  function menuCompleteVfxPlan(detail) {
    const completed = Math.floor(Number(detail && detail.completed) || 0);
    if (completed < 1) return { show: false, completed, arrowRain: false };
    const grand = completed % 5 === 0;
    return {
      show: true, completed, grand,
      color: grand ? '#e9b44c' : ['#ffd166', '#f4a261', '#e76f51'][Math.min(2, Math.floor((completed - 1) / 5))],
      circleSize: Math.min(4.4, 3.4 + completed * 0.07),
      roseSize: Math.min(1.35, 1.05 + completed * 0.02),
      arrowRain: grand
    };
  }
  let pendingMenuCompleteVfx = null;
  function spawnMenuCompleteVfx(plan) { spawnMomentVfx(plan, 'menu-complete'); }
  function flushMenuCompleteVfx() {
    if (!pendingMenuCompleteVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingMenuCompleteVfx;
    pendingMenuCompleteVfx = null;
    spawnMenuCompleteVfx(queued);
  }
  window.addEventListener('kotoba:menu-complete', (e) => {
    const plan = menuCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingMenuCompleteVfx = plan;
      if (dlg && !dlg.__menuCompleteVfxHook) {
        dlg.__menuCompleteVfxHook = true;
        dlg.addEventListener('close', flushMenuCompleteVfx);
      }
      return;
    }
    spawnMenuCompleteVfx(plan);
  });

  // Cycle 416: quest completion VFX. Turning in a quest (the only
  // path is the phone quest tab) was toast/sound only, unlike every
  // other celebration moment. Main-story quests are grand (gold +
  // arrow rain, ending quest largest); side quests get warm amber;
  // same-day decayed repeats stay small and muted so farming the
  // repeatable board does not spam grand effects. Queues while a
  // dialog or the phone modal is open and plays at the player on
  // close (same pattern as menu completion).
  function questCompleteVfxPlan(detail) {
    const d = detail || {};
    if (d.chain !== 'main' && d.chain !== 'side') {
      return { show: false, arrowRain: false };
    }
    const main = d.chain === 'main';
    const decayed = !!d.decayed;
    const ending = main && !!d.ending;
    const grand = main && !decayed;
    return {
      show: true, chain: d.chain, main, decayed, ending, grand,
      color: decayed ? '#adb5bd' : (grand ? '#e9b44c' : '#ffd166'),
      circleSize: decayed ? 3.0 : (ending ? 4.4 : (main ? 4.2 : 3.7)),
      roseSize: decayed ? 0.9 : (ending ? 1.35 : (main ? 1.25 : 1.1)),
      arrowRain: grand
    };
  }
  let pendingQuestCompleteVfx = null;
  function spawnQuestCompleteVfx(plan) { spawnMomentVfx(plan, 'quest-complete'); }
  function flushQuestCompleteVfx() {
    if (!pendingQuestCompleteVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingQuestCompleteVfx;
    pendingQuestCompleteVfx = null;
    spawnQuestCompleteVfx(queued);
  }
  window.addEventListener('kotoba:quest-complete', (e) => {
    const plan = questCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingQuestCompleteVfx = plan;
      if (dlg && !dlg.__questCompleteVfxHook) {
        dlg.__questCompleteVfxHook = true;
        dlg.addEventListener('close', flushQuestCompleteVfx);
      }
      return;
    }
    spawnQuestCompleteVfx(plan);
  });

  /*QUEST-ACCEPT-VFX-CORE-START*/
  function questAcceptVfxPlan(detail) {
    const d = detail || {};
    if (d.chain !== 'main' && d.chain !== 'side') {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const main = d.chain === 'main';
    const repeat = !!d.repeat;
    const grand = main && !repeat;
    return {
      show: true, chain: d.chain, main, repeat, grand,
      label: main ? '메인 퀘스트 수주!' : '퀘스트 수주!',
      color: repeat ? '#adb5bd' : (grand ? '#e9b44c' : '#ffd166'),
      circleSize: repeat ? 3.0 : (main ? 4.6 : 3.9),
      roseSize: repeat ? 0.9 : (main ? 1.45 : 1.2),
      arrowRain: grand,
      bursts: repeat ? 1 : (main ? 3 : 2)
    };
  }
  /*QUEST-ACCEPT-VFX-CORE-END*/
  // Cycle 482: quest-accept celebration. Accepting a quest (often
  // right after the giver's story intro) was a UI blip + toast only,
  // unlike quest completion. Main quests are grand (gold + arrow
  // rain, 3 bursts); side quests warm amber (2 bursts); repeatable
  // re-accepts stay small and muted. Queues while a dialog or the
  // phone modal is open and plays at the player on close.
  let pendingQuestAcceptVfx = null;
  function spawnQuestAcceptVfx(plan) {
    spawnMomentVfx(plan, 'quest-accept');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'quest-accept-' + i), i * 380);
    }
    if (Sound.questAccept) Sound.questAccept(plan.chain, plan.grand);
    else Sound.reward();
    haptic([35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.label, 'crit');
  }
  function flushQuestAcceptVfx() {
    if (!pendingQuestAcceptVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingQuestAcceptVfx;
    pendingQuestAcceptVfx = null;
    spawnQuestAcceptVfx(queued);
  }
  window.addEventListener('kotoba:quest-accept', (e) => {
    const plan = questAcceptVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingQuestAcceptVfx = plan;
      if (dlg && !dlg.__questAcceptVfxHook) {
        dlg.__questAcceptVfxHook = true;
        dlg.addEventListener('close', flushQuestAcceptVfx);
      }
      return;
    }
    spawnQuestAcceptVfx(plan);
  });

  /*META-PURCHASE-VFX-CORE-START*/
  function metaPurchaseVfxPlan(detail) {
    const d = detail || {};
    if (d.kind === 'freeze') {
      const count = Math.max(1, Math.floor(Number(d.count) || 1));
      const grand = count % 3 === 0;
      return {
        show: true, kind: d.kind, count, grand, tierUp: 0,
        priority: grand ? 3 : 1,
        label: '스트릭 보호권 구매!',
        color: grand ? '#e9b44c' : '#74c0fc',
        circleSize: grand ? 4.8 : 3.9,
        roseSize: grand ? 1.5 : 1.2,
        arrowRain: grand,
        bursts: grand ? 3 : 2
      };
    }
    if (d.kind === 'offering') {
      const tierUp = Math.max(0, Math.floor(Number(d.tierUp) || 0));
      const grand = tierUp > 0;
      return {
        show: true, kind: d.kind, count: 1, grand, tierUp,
        priority: grand ? 4 : 2,
        label: grand ? '정화 단계 달성!' : '언령 공물 봉헌!',
        color: grand ? '#e9b44c' : '#2ec4b6',
        circleSize: grand ? 5.4 : 4.1,
        roseSize: grand ? 1.7 : 1.3,
        arrowRain: grand,
        bursts: grand ? 4 : 2
      };
    }
    return { show: false, arrowRain: false, bursts: 0, priority: 0 };
  }
  /*META-PURCHASE-VFX-CORE-END*/
  // Cycle 484: streak-freeze purchase + purification offering. Both
  // expensive meta purchases were a reward blip + toast inside the
  // phone, and an offering tier-up never reached the purification
  // VFX at all. Freeze stock milestones (every 3) and offering
  // tier-ups are grand; repeat buys while the phone stays open merge
  // into one celebration at the highest priority.
  let pendingMetaPurchaseVfx = null;
  function spawnMetaPurchaseVfx(plan) {
    spawnMomentVfx(plan, 'meta-purchase');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'meta-purchase-' + i), i * 380);
    }
    if (Sound.metaPurchase) Sound.metaPurchase(plan.kind, plan.grand);
    else Sound.reward();
    haptic([35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.label, 'crit');
  }
  function flushMetaPurchaseVfx() {
    if (!pendingMetaPurchaseVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingMetaPurchaseVfx;
    pendingMetaPurchaseVfx = null;
    spawnMetaPurchaseVfx(queued);
  }
  window.addEventListener('kotoba:meta-purchase', (e) => {
    const plan = metaPurchaseVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      if (pendingMetaPurchaseVfx) {
        const purchases = (pendingMetaPurchaseVfx.purchases || 1) + 1;
        if (plan.priority >= pendingMetaPurchaseVfx.priority) {
          pendingMetaPurchaseVfx = plan;
        }
        pendingMetaPurchaseVfx.purchases = purchases;
      } else {
        plan.purchases = 1;
        pendingMetaPurchaseVfx = plan;
      }
      if (dlg && !dlg.__metaPurchaseVfxHook) {
        dlg.__metaPurchaseVfxHook = true;
        dlg.addEventListener('close', flushMetaPurchaseVfx);
      }
      return;
    }
    spawnMetaPurchaseVfx(plan);
  });

  // Cycle 417: dungeon chest + shrine blessing VFX. Opening a
  // treasure chest (the dungeon's main reward) and receiving the
  // kotodama shrine blessing were toast/sound only, unlike boss
  // defeat and every other celebration moment. Special chests
  // (treasure floor / pre-boss floor) are grand (gold + arrow
  // rain); plain chests get warm amber; the shrine gets teal
  // (heal). The quiz dialog closes before onSuccess fires, so the
  // effect normally plays immediately at the player; the queue
  // guard covers any dialog/phone still open.
  function dungeonRewardVfxPlan(detail) {
    const d = detail || {};
    if (d.kind === 'chest') {
      const special = !!d.special;
      return {
        show: true, kind: d.kind, special, grand: true, applause: true,
        bursts: special ? 4 : 3, confetti: special ? 72 : 48,
        color: special ? '#e9b44c' : '#ffd166',
        circleSize: special ? 6.0 : 5.2,
        roseSize: special ? 1.9 : 1.6,
        arrowRain: true
      };
    }
    if (d.kind === 'shrine') {
      return {
        show: true, kind: d.kind, grand: false, color: '#2ec4b6',
        circleSize: 3.8, roseSize: 1.15, arrowRain: false
      };
    }
    return { show: false, arrowRain: false };
  }
  let pendingDungeonRewardVfx = null;
  // Cycle 682: applause overlay removal was a bare setTimeout, so
  // an app switch right after opening a chest erased the badge
  // unseen (word card 681 / toast 238 pattern). Freeze its dwell
  // while hidden; a fresh applause restarts the same timer.
  let chestApplauseEl = null;
  const chestApplauseDwell = registerVisibleDwellTimer(() => {
    if (chestApplauseEl) { chestApplauseEl.remove(); chestApplauseEl = null; }
  });
  function spawnChestApplauseOverlay(plan) {
    // Cycle 418 (user feedback): unmistakable applause moment --
    // big clapping badge + gold confetti rain (reuses cycle 181
    // quiz-celebration CSS), pointer-transparent, auto-removed.
    try {
      const old = document.querySelector('.chest-applause');
      if (old) old.remove();
      const wrap = document.createElement('div');
      wrap.className = 'quiz-celebration chest-applause';
      wrap.setAttribute('aria-hidden', 'true');
      const badge = document.createElement('div');
      badge.className = 'quiz-celebration-badge chest-applause-badge';
      badge.textContent = plan.special ? '👏👏👏 짝짝짝! 특별 보물상자!' : '👏👏👏 짝짝짝! 보물상자 개봉!';
      wrap.appendChild(badge);
      const colors = ['#e9b44c', '#ffd166', '#ff8fab', '#2ec4b6', '#fff3c4'];
      for (let i = 0; i < (plan.confetti || 48); i++) {
        const piece = document.createElement('span');
        piece.className = 'quiz-confetti-piece';
        piece.style.background = colors[i % colors.length];
        piece.style.setProperty('--cx', `${(Math.random() * 2 - 1) * 46}vw`);
        piece.style.setProperty('--cy', `${(Math.random() * 2 - 0.6) * 52}vh`);
        piece.style.setProperty('--cr', `${Math.random() * 720 - 360}deg`);
        piece.style.animationDelay = `${Math.random() * 0.35}s`;
        wrap.appendChild(piece);
      }
      document.body.appendChild(wrap);
      chestApplauseEl = wrap;
      chestApplauseDwell.start(2100);
    } catch (e) { /* overlay is decoration only */ }
  }
  function spawnDungeonRewardVfx(plan) {
    spawnMomentVfx(plan, 'dungeon-reward');
    if (!plan || !plan.applause) return;
    spawnChestApplauseOverlay(plan);
    haptic([60, 40, 60, 40, 120]);
    // Repeated celebration bursts around the player so the moment
    // reads even if the first burst is behind the toast.
    const bursts = plan.bursts || 3;
    for (let i = 1; i < bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'dungeon-reward-' + i), i * 380);
    }
  }
  /*GOLDEN-GATHER-VFX-CORE-START*/
  function goldenGatherVfxPlan(golden, qty) {
    if (!golden) return { show: false, arrowRain: false, bursts: 0 };
    const triple = (Math.floor(Number(qty) || 1)) > 1;
    return {
      show: true, triple,
      color: '#e9b44c',
      circleSize: triple ? 5.2 : 4.2,
      roseSize: triple ? 1.6 : 1.25,
      arrowRain: true,
      bursts: triple ? 3 : 2
    };
  }
  /*GOLDEN-GATHER-VFX-CORE-END*/
  // Cycle 419: golden gather node celebration (VFX + sound +
  // haptic + gold floating text), wired to both gather paths.
  function spawnGoldenGatherVfx(golden, qty, nx, nz) {
    const plan = goldenGatherVfxPlan(golden, qty);
    if (!plan.show) return;
    spawnMomentVfx(plan, 'golden-gather');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'golden-gather-' + i), i * 380);
    }
    if (Sound.goldenGather) Sound.goldenGather(qty); else Sound.levelUp();
    haptic([50, 40, 90]);
    spawnFloatingText(new THREE.Vector3(nx, 2.6, nz), '황금 채집!', 'crit');
  }
  /*ROOM-CLEAR-VFX-CORE-START*/
  function roomClearVfxPlan(mobCount, floor) {
    const count = Math.max(0, Math.floor(Number(mobCount) || 0));
    if (count < 2) return { show: false, count, arrowRain: false, bursts: 0 };
    const deep = Math.max(1, Math.floor(Number(floor) || 1)) >= 10;
    const grand = count >= 3 || deep;
    return {
      show: true, count, deep, grand,
      color: grand ? '#e9b44c' : '#51cf66',
      circleSize: grand ? 5.0 : 4.2,
      roseSize: grand ? 1.55 : 1.25,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*ROOM-CLEAR-VFX-CORE-END*/
  // Cycle 420: dungeon room-clear celebration. Clearing a pack room
  // (the dungeon's most frequent reward, once per room per day) was
  // toast + generic reward blip only, unlike chest/shrine/boss
  // moments. Green clear ring for a pair, gold + arrow rain for a
  // 3+ pack or a deep floor, synthesized applause, haptic, floating
  // label. Only fires on the claimed path, so repeat clears of an
  // already-claimed room stay quiet.
  function spawnRoomClearVfx(mobCount, floor) {
    const plan = roomClearVfxPlan(mobCount, floor);
    if (!plan.show) return;
    spawnMomentVfx(plan, 'room-clear');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'room-clear-' + i), i * 380);
    }
    if (Sound.roomClear) Sound.roomClear(mobCount, floor); else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '방 정리 완료!', 'crit');
  }
  /*LADDER-FOUND-VFX-CORE-START*/
  function ladderFoundVfxPlan(nextFloor) {
    const next = Math.floor(Number(nextFloor) || 0);
    if (next < 2) return { show: false, arrowRain: false, bursts: 0 };
    const exit = next > 20;
    const grand = exit || next >= 10;
    return {
      show: true, next, exit, grand,
      color: grand ? '#e9b44c' : '#2ec4b6',
      circleSize: grand ? 5.0 : 4.2,
      roseSize: grand ? 1.55 : 1.25,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*LADDER-FOUND-VFX-CORE-END*/
  // Cycle 436: dungeon stair discovery was toast + generic blip
  // (the ougi path had no sound at all), unlike room-clear/chest/
  // boss moments. One handler for slash/ougi/pet paths: teal
  // circle + rose, gold + arrow rain on deep floors and the
  // 20F conquest exit, synthesized chime applause, haptic,
  // floating label.
  function handleLadderFound(nextFloor) {
    const plan = ladderFoundVfxPlan(nextFloor);
    if (plan.show) {
      spawnMomentVfx(plan, 'ladder-found');
      for (let i = 1; i < plan.bursts; i++) {
        setTimeout(() => spawnMomentVfx(plan, 'ladder-found-' + i), i * 380);
      }
      if (Sound.ladderFound) Sound.ladderFound(plan.next); else Sound.reward();
      haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
      spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
        plan.exit ? '제패 출구 개방!' : '계단 발견!', 'crit');
    }
    showToast(plan.exit ? '20층 제패 출구가 열렸습니다!'
      : `${plan.next}층으로 내려가는 계단을 발견했습니다!`);
  }
  /*ONBOARDING-COMPLETE-VFX-CORE-START*/
  function onboardingCompleteVfxPlan(quiet) {
    if (quiet) return { show: false, arrowRain: false, bursts: 0 };
    return {
      show: true, grand: true,
      color: '#e9b44c', circleSize: 5.2, roseSize: 1.6,
      arrowRain: true, bursts: 3
    };
  }
  /*ONBOARDING-COMPLETE-VFX-CORE-END*/
  // Cycle 421: onboarding completion celebration. The first-30-seconds
  // payoff (word -> NPC -> first kill) was toast-only, unlike quest,
  // chest and room-clear moments. Gold circle + rose + arrow rain in
  // three bursts, synthesized applause, haptic and a floating label.
  // The quiet zone-skip path stays silent.
  function spawnOnboardingCompleteVfx() {
    const plan = onboardingCompleteVfxPlan(false);
    if (!plan.show) return;
    spawnMomentVfx(plan, 'onboarding-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'onboarding-complete-' + i), i * 380);
    }
    if (Sound.onboardingComplete) Sound.onboardingComplete(); else Sound.levelUp();
    haptic([50, 40, 90]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '온보딩 완료!', 'crit');
  }
  /*REVIEW-SESSION-COMPLETE-VFX-CORE-START*/
  function reviewSessionCompleteVfxPlan(detail) {
    const d = detail || {};
    const done = Math.max(0, Math.floor(Number(d.done) || 0));
    const goal = Math.max(0, Math.floor(Number(d.goal) || 0));
    if (!goal || done < goal) return { show: false, arrowRain: false, bursts: 0 };
    const remainingDue = Math.max(0, Math.floor(Number(d.remainingDue) || 0));
    const grand = remainingDue === 0 || goal >= 20;
    return {
      show: true, done, goal, ahead: !!d.ahead, remainingDue, grand,
      color: grand ? '#e9b44c' : (d.ahead ? '#2ec4b6' : '#4dabf7'),
      circleSize: grand ? 5.2 : 4.4,
      roseSize: grand ? 1.6 : 1.3,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*REVIEW-SESSION-COMPLETE-VFX-CORE-END*/
  // Cycle 423: FSRS review-session completion was a phone card +
  // levelUp blip only, unlike daily-words/quest/chest moments.
  // Queue while the phone/dialog covers the world; play gold (all
  // due cleared or 20-card session) or blue/teal circle + rose,
  // applause, haptic and floating label at the player on close.
  let pendingReviewSessionVfx = null;
  function spawnReviewSessionCompleteVfx(plan) {
    spawnMomentVfx(plan, 'review-session-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'review-session-complete-' + i), i * 380);
    }
    if (Sound.reviewSessionComplete) Sound.reviewSessionComplete(plan.done, plan.goal, plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '복습 세션 완료!', 'crit');
  }
  function flushReviewSessionVfx() {
    if (!pendingReviewSessionVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingReviewSessionVfx;
    pendingReviewSessionVfx = null;
    spawnReviewSessionCompleteVfx(queued);
  }
  window.addEventListener('kotoba:review-session-cancel', () => {
    pendingReviewSessionVfx = null;
  });
  window.addEventListener('kotoba:review-session-complete', (e) => {
    const plan = reviewSessionCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingReviewSessionVfx = plan;
      if (dlg && !dlg.__reviewSessionVfxHook) {
        dlg.__reviewSessionVfxHook = true;
        dlg.addEventListener('close', flushReviewSessionVfx);
      }
      return;
    }
    spawnReviewSessionCompleteVfx(plan);
  });
  /*WEAPON-FORGED-VFX-CORE-START*/
  function weaponForgedVfxPlan(detail) {
    const d = detail || {};
    const tier = Math.max(0, Math.floor(Number(d.tier) || 0));
    if (tier < 2) return { show: false, arrowRain: false, bursts: 0 };
    const grand = tier >= 5;
    return {
      show: true, tier, grand,
      color: grand ? '#e9b44c' : (tier >= 3 ? '#ff8fab' : '#8fc79b'),
      circleSize: grand ? 5.4 : 4.6,
      roseSize: grand ? 1.7 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*WEAPON-FORGED-VFX-CORE-END*/
  // Cycle 425: forging a new katana (T2/T3/T5, materials + yen) was
  // a toast + levelUp blip only, unlike quest/chest/review moments.
  // Queue while the phone/dialog covers the world; play tier-coloured
  // circle + rose, forge applause, haptic and floating label on close.
  // Equip-only clicks never dispatch, so they stay quiet.
  let pendingWeaponForgedVfx = null;
  function spawnWeaponForgedVfx(plan) {
    spawnMomentVfx(plan, 'weapon-forged');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'weapon-forged-' + i), i * 380);
    }
    if (Sound.weaponForged) Sound.weaponForged(plan.tier);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '제련 성공!', 'crit');
  }
  function flushWeaponForgedVfx() {
    if (!pendingWeaponForgedVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingWeaponForgedVfx;
    pendingWeaponForgedVfx = null;
    spawnWeaponForgedVfx(queued);
  }
  window.addEventListener('kotoba:weapon-forged', (e) => {
    const plan = weaponForgedVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingWeaponForgedVfx = plan;
      if (dlg && !dlg.__weaponForgedVfxHook) {
        dlg.__weaponForgedVfxHook = true;
        dlg.addEventListener('close', flushWeaponForgedVfx);
      }
      return;
    }
    spawnWeaponForgedVfx(plan);
  });
  /*GEAR-ACQUIRED-VFX-CORE-START*/
  function gearAcquiredVfxPlan(detail) {
    const d = detail || {};
    if (d.kind !== 'avatar' && d.kind !== 'costume') {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const tiers = { common: 1, rare: 2, epic: 3, legendary: 4 };
    const tier = tiers[d.rarity] || 0;
    if (!tier) return { show: false, arrowRain: false, bursts: 0 };
    const grand = tier >= 3;
    return {
      show: true, kind: d.kind, rarity: d.rarity, tier, grand,
      count: Math.max(1, Math.floor(Number(d.count) || 1)),
      color: ['#4cc9f0', '#4dabf7', '#b197fc', '#e9b44c'][tier - 1],
      circleSize: 4.2 + tier * 0.35,
      roseSize: 1.2 + tier * 0.13,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*GEAR-ACQUIRED-VFX-CORE-END*/
  // Cycle 426: first-time avatar gear / pet costume purchases were
  // toast + levelUp blip inside the shop dialog, despite costing up
  // to ¥15,000 or 26 stamps and permanently expanding the collection.
  // Rarity-coloured circle + rose (epic/legendary grand + arrow
  // rain), register applause, haptic and floating label. Several
  // purchases before closing aggregate into the highest rarity.
  let pendingGearAcquiredVfx = null;
  function spawnGearAcquiredVfx(plan) {
    spawnMomentVfx(plan, 'gear-acquired');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'gear-acquired-' + i), i * 380);
    }
    if (Sound.gearAcquired) Sound.gearAcquired(plan.tier);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.kind === 'costume' ? '새 코스튬 획득!' : '새 장비 획득!', 'crit');
  }
  function flushGearAcquiredVfx() {
    if (!pendingGearAcquiredVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingGearAcquiredVfx;
    pendingGearAcquiredVfx = null;
    spawnGearAcquiredVfx(queued);
  }
  window.addEventListener('kotoba:gear-acquired', (e) => {
    const plan = gearAcquiredVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      if (pendingGearAcquiredVfx) {
        plan.count += pendingGearAcquiredVfx.count;
        if (pendingGearAcquiredVfx.tier > plan.tier) {
          const count = plan.count;
          Object.assign(plan, pendingGearAcquiredVfx, { count });
        }
      }
      pendingGearAcquiredVfx = plan;
      if (dlg && !dlg.__gearAcquiredVfxHook) {
        dlg.__gearAcquiredVfxHook = true;
        dlg.addEventListener('close', flushGearAcquiredVfx);
      }
      return;
    }
    spawnGearAcquiredVfx(plan);
  });
  /*ITEM-CRAFTED-VFX-CORE-START*/
  function itemCraftedVfxPlan(detail) {
    const d = detail || {};
    const qty = Math.floor(Number(d.qty) || 0);
    const mats = Math.floor(Number(d.materialCount) || 0);
    if (!d.output || qty < 1 || mats < 1) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const grand = mats >= 5 || qty >= 3;
    return {
      show: true, output: d.output, qty, materialCount: mats, grand,
      count: 1,
      color: grand ? '#e9b44c' : '#ffa94d',
      circleSize: grand ? 5.6 : 4.6,
      roseSize: grand ? 1.7 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*ITEM-CRAFTED-VFX-CORE-END*/
  // Cycle 427: workshop crafting (8 recipes) was toast + levelUp
  // blip inside the shop dialog. Amber circle + rose, heavy recipes
  // (5+ materials or 3+ output) grand gold + arrow rain, mortar
  // applause, haptic, floating label; repeated crafts aggregate.
  let pendingItemCraftedVfx = null;
  function spawnItemCraftedVfx(plan) {
    spawnMomentVfx(plan, 'item-crafted');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'item-crafted-' + i), i * 380);
    }
    if (Sound.itemCrafted) Sound.itemCrafted(plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '제작 완료!', 'crit');
  }
  function flushItemCraftedVfx() {
    if (!pendingItemCraftedVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingItemCraftedVfx;
    pendingItemCraftedVfx = null;
    spawnItemCraftedVfx(queued);
  }
  window.addEventListener('kotoba:item-crafted', (e) => {
    const plan = itemCraftedVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      if (pendingItemCraftedVfx) {
        plan.count += pendingItemCraftedVfx.count;
        if (pendingItemCraftedVfx.grand && !plan.grand) {
          const count = plan.count;
          Object.assign(plan, pendingItemCraftedVfx, { count });
        }
      }
      pendingItemCraftedVfx = plan;
      if (dlg && !dlg.__itemCraftedVfxHook) {
        dlg.__itemCraftedVfxHook = true;
        dlg.addEventListener('close', flushItemCraftedVfx);
      }
      return;
    }
    spawnItemCraftedVfx(plan);
  });
  /*MEAL-BUFF-VFX-CORE-START*/
  function mealBuffVfxPlan(detail) {
    const d = detail || {};
    const price = Math.floor(Number(d.price) || 0);
    const atk = Math.floor(Number(d.atkPct) || 0);
    if (price < 1 || atk < 1) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const grand = price >= 2000;
    return {
      show: true, price, atkPct: atk, grand, count: 1,
      color: grand ? '#e9b44c' : '#ff9f43',
      circleSize: grand ? 5.6 : 4.6,
      roseSize: grand ? 1.7 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*MEAL-BUFF-VFX-CORE-END*/
  // Cycle 467: shop meal buffs (ramen/crepe/ningyoyaki etc. full
  // heal + 5-min ATK/drop buff) were toast + levelUp blip inside the
  // shop dialog, unlike crafting/gear moments. Warm orange circle +
  // rose, premium meals (\u00a52,000+) grand gold + arrow rain, slurp
  // applause, haptic, floating label; queued until dialog close and
  // repeated meals aggregate to the grandest.
  let pendingMealBuffVfx = null;
  function spawnMealBuffVfx(plan) {
    spawnMomentVfx(plan, 'meal-buff');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'meal-buff-' + i), i * 380);
    }
    if (Sound.mealBuff) Sound.mealBuff(plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '\uc644\uc2dd! \ubc84\ud504 \ud68d\ub4dd!', 'crit');
  }
  function flushMealBuffVfx() {
    if (!pendingMealBuffVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingMealBuffVfx;
    pendingMealBuffVfx = null;
    spawnMealBuffVfx(queued);
  }
  window.addEventListener('kotoba:meal-buff', (e) => {
    const plan = mealBuffVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      if (pendingMealBuffVfx) {
        plan.count += pendingMealBuffVfx.count;
        if (pendingMealBuffVfx.grand && !plan.grand) {
          const count = plan.count;
          Object.assign(plan, pendingMealBuffVfx, { count });
        }
      }
      pendingMealBuffVfx = plan;
      if (dlg && !dlg.__mealBuffVfxHook) {
        dlg.__mealBuffVfxHook = true;
        dlg.addEventListener('close', flushMealBuffVfx);
      }
      return;
    }
    spawnMealBuffVfx(plan);
  });
  /*POSTBOX-LETTER-VFX-CORE-START*/
  function postboxLetterVfxPlan(detail) {
    const d = detail || {};
    if (!d.opened) return { show: false, arrowRain: false, bursts: 0 };
    const collected = Math.max(0, Math.floor(Number(d.postalCollected) || 0));
    const total = Math.max(0, Math.floor(Number(d.postalTotal) || 0));
    const postalComplete = !!d.postalAdded && total > 0 && collected >= total;
    const grand = postalComplete || (!!d.wordFound && !!d.postalAdded);
    return {
      show: true, grand, postalComplete,
      wordFound: !!d.wordFound, postalAdded: !!d.postalAdded,
      color: grand ? '#e9b44c' : '#e63946',
      circleSize: grand ? 5.6 : 4.6,
      roseSize: grand ? 1.7 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*POSTBOX-LETTER-VFX-CORE-END*/
  // Cycle 468: the once-a-day postbox letter (word discovery + postal
  // word + yen) was toast + reward blip + one floating glyph, unlike
  // other daily moments. Postbox-red circle + rose at the postbox,
  // gold grand + arrow rain when both words land / the postal set
  // completes, mailbox applause, haptic, floating label. The
  // already-today path stays quiet.
  function spawnPostboxLetterVfx(detail, prop) {
    const plan = postboxLetterVfxPlan(detail);
    if (!plan.show) return;
    if (prop && typeof prop.x === 'number' && typeof prop.z === 'number') {
      plan.x = prop.x; plan.z = prop.z;
    }
    spawnMomentVfx(plan, 'postbox-letter');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'postbox-letter-' + i), i * 380);
    }
    if (Sound.postboxLetter) Sound.postboxLetter(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(
      typeof plan.x === 'number' ? plan.x : state.player.x, 2.4,
      typeof plan.z === 'number' ? plan.z : state.player.z),
      '\ud3b8\uc9c0 \ub3c4\ucc29!', 'crit');
  }
  /*PET-FEED-VFX-CORE-START*/
  function petFeedVfxPlan(detail) {
    const d = detail || {};
    const price = Math.floor(Number(d.price) || 0);
    if (!d.fed || price < 1) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const grand = price >= 800;
    return {
      show: true, price, grand,
      color: grand ? '#e9b44c' : '#ff8fab',
      circleSize: grand ? 5.2 : 4.2,
      roseSize: grand ? 1.6 : 1.3,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*PET-FEED-VFX-CORE-END*/
  // Cycle 469: pet feeding (snack + 90s ATK buff + bond) was a
  // reward blip + one ring at the pet, unlike meal-buff/postbox
  // moments. Heart-pink circle + rose at the pet, premium snacks
  // (\u00a5800+) grand gold + arrow rain, munch applause, haptic,
  // floating label. Bond level-up keeps its own VFX (cycle 441).
  function spawnPetFeedVfx(detail) {
    const plan = petFeedVfxPlan(detail);
    if (!plan.show) return;
    plan.x = petPos.x; plan.z = petPos.z;
    spawnMomentVfx(plan, 'pet-feed');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'pet-feed-' + i), i * 380);
    }
    if (Sound.petFeed) Sound.petFeed(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(petPos.x, 2.3, petPos.z),
      '\ub9db\uc788\uac8c \uba39\uc5c8\uc5b4\uc694!', 'crit');
  }
  /*OMIKUJI-DRAW-VFX-CORE-START*/
  function omikujiDrawVfxPlan(detail) {
    const d = detail || {};
    if (!d.drawn || d.alreadyToday) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const collected = Math.max(0, Math.floor(Number(d.collectionCount) || 0));
    const total = Math.max(0, Math.floor(Number(d.totalCount) || 0));
    const complete = !!d.isNew && total > 0 && collected >= total;
    const milestone = !!d.isNew && collected > 0 && collected % 10 === 0;
    const grand = complete || milestone;
    return {
      show: true, isNew: !!d.isNew, collected, total, complete, milestone, grand,
      color: grand ? '#e9b44c' : (d.isNew ? '#ff8fab' : '#c8b6e2'),
      circleSize: grand ? 6.0 : (d.isNew ? 5.0 : 4.2),
      roseSize: grand ? 1.9 : (d.isNew ? 1.5 : 1.25),
      arrowRain: grand,
      bursts: grand ? 4 : (d.isNew ? 3 : 2)
    };
  }
  /*OMIKUJI-DRAW-VFX-CORE-END*/
  // Cycle 470: the once-a-day Meiji Jingu omikuji waka draw was a
  // reward blip inside the shrine dialog, unlike the daily postbox
  // letter (468). Sakura circle + rose, new waka stronger, every-10
  // and 30/30 completion grand gold + arrow rain, suzu-bell applause,
  // haptic, floating label; queued until the shrine dialog closes.
  // The already-today path stays quiet.
  let pendingOmikujiDrawVfx = null;
  function spawnOmikujiDrawVfx(plan) {
    spawnMomentVfx(plan, 'omikuji-draw');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'omikuji-draw-' + i), i * 380);
    }
    if (Sound.omikujiDraw) Sound.omikujiDraw(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '\uc624\ub298\uc758 \uc640\uce74!', 'crit');
  }
  function flushOmikujiDrawVfx() {
    if (!pendingOmikujiDrawVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingOmikujiDrawVfx;
    pendingOmikujiDrawVfx = null;
    spawnOmikujiDrawVfx(queued);
  }
  window.addEventListener('kotoba:omikuji-draw', (e) => {
    const plan = omikujiDrawVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingOmikujiDrawVfx = plan;
      if (dlg && !dlg.__omikujiDrawVfxHook) {
        dlg.__omikujiDrawVfxHook = true;
        dlg.addEventListener('close', flushOmikujiDrawVfx);
      }
      return;
    }
    spawnOmikujiDrawVfx(plan);
  });
  /*EMA-HUNG-VFX-CORE-START*/
  function emaHungVfxPlan(detail) {
    const d = detail || {};
    if (!d.hung) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const total = Math.max(0, Math.floor(Number(d.totalHung) || 0));
    const first = total === 1;
    const milestone = total > 0 && total % 10 === 0;
    const grand = milestone;
    return {
      show: true, total, first, milestone, grand,
      color: grand ? '#e9b44c' : (first ? '#ff8fab' : '#f0a868'),
      circleSize: grand ? 6.0 : (first ? 5.0 : 4.2),
      roseSize: grand ? 1.9 : (first ? 1.5 : 1.25),
      arrowRain: grand,
      bursts: grand ? 4 : (first ? 3 : 2)
    };
  }
  /*EMA-HUNG-VFX-CORE-END*/
  // Cycle 471: hanging an ema wish at Meiji Jingu was a reward blip
  // inside the shrine dialog, unlike the omikuji draw (470). Warm
  // amber circle + rose, first ema sakura stronger, every-10 rack
  // milestone grand gold + arrow rain, plaque-knock applause,
  // haptic, floating label; queued until the shrine dialog closes.
  // Validation/rate-limit failures never dispatch, so they stay quiet.
  let pendingEmaHungVfx = null;
  function spawnEmaHungVfx(plan) {
    spawnMomentVfx(plan, 'ema-hung');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'ema-hung-' + i), i * 380);
    }
    if (Sound.emaHung) Sound.emaHung(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '\uc18c\uc6d0 \uc131\ucde8!', 'crit');
  }
  function flushEmaHungVfx() {
    if (!pendingEmaHungVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingEmaHungVfx;
    pendingEmaHungVfx = null;
    spawnEmaHungVfx(queued);
  }
  window.addEventListener('kotoba:ema-hung', (e) => {
    const plan = emaHungVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingEmaHungVfx = plan;
      if (dlg && !dlg.__emaHungVfxHook) {
        dlg.__emaHungVfxHook = true;
        dlg.addEventListener('close', flushEmaHungVfx);
      }
      return;
    }
    spawnEmaHungVfx(plan);
  });
  /*CODEX-QUIZ-VFX-CORE-START*/
  function codexQuizVfxPlan(detail) {
    const d = detail || {};
    if (!d.first) return { show: false, arrowRain: false, bursts: 0 };
    const count = Math.max(1, Number(d.completedCount) || 1);
    const grand = count % 10 === 0;
    return {
      show: true, grand, completedCount: count,
      color: grand ? '#e9b44c' : '#5b8def',
      circleSize: grand ? 5.8 : 4.8,
      roseSize: grand ? 1.8 : 1.45,
      arrowRain: grand,
      bursts: grand ? 4 : 3
    };
  }
  /*CODEX-QUIZ-VFX-CORE-END*/
  // Cycle 474: first codex-quiz completion (grammar / idiom /
  // anime / keigo cards) was a reward blip inside the phone,
  // unlike review-session completion (423). Blue circle + rose
  // bursts, gold grand every 10th card, page-flip applause;
  // queued until the phone closes. Repeat correct answers and
  // wrong answers never dispatch, so they stay quiet.
  let pendingCodexQuizVfx = null;
  function spawnCodexQuizVfx(plan) {
    spawnMomentVfx(plan, 'codex-quiz');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'codex-quiz-' + i), i * 380);
    }
    if (Sound.codexQuiz) Sound.codexQuiz(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '도감 퀴즈 완료!', 'crit');
  }
  function flushCodexQuizVfx() {
    if (!pendingCodexQuizVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingCodexQuizVfx;
    pendingCodexQuizVfx = null;
    spawnCodexQuizVfx(queued);
  }
  window.addEventListener('kotoba:codex-quiz-complete', (e) => {
    const plan = codexQuizVfxPlan(e && e.detail);
    if (!plan.show) { Sound.reward(); return; }
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingCodexQuizVfx = plan;
      if (dlg && !dlg.__codexQuizVfxHook) {
        dlg.__codexQuizVfxHook = true;
        dlg.addEventListener('close', flushCodexQuizVfx);
      }
      return;
    }
    spawnCodexQuizVfx(plan);
  });
  /*SILHOUETTE-DISCOVERY-VFX-CORE-START*/
  function silhouetteDiscoveryVfxPlan(detail) {
    const d = detail || {};
    if (!d.discovered) return { show: false, arrowRain: false, bursts: 0 };
    const count = Math.max(1, Number(d.seenCount) || 1);
    const grand = count % 25 === 0;
    return {
      show: true, grand, seenCount: count,
      color: grand ? '#e9b44c' : '#2fb3a6',
      circleSize: grand ? 5.8 : 4.6,
      roseSize: grand ? 1.8 : 1.4,
      arrowRain: grand,
      bursts: grand ? 4 : 2
    };
  }
  /*SILHOUETTE-DISCOVERY-VFX-CORE-END*/
  // Cycle 475: discovering a silhouette word on a shop display
  // was a reward blip inside the dialog, unlike codex-quiz
  // completion (474). Teal circle + rose bursts, gold grand
  // every 25th discovery, magnifier-chime applause; queued
  // until the dialog closes. Already-seen words never dispatch.
  let pendingSilhouetteDiscoveryVfx = null;
  function spawnSilhouetteDiscoveryVfx(plan) {
    spawnMomentVfx(plan, 'silhouette-discovery');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'silhouette-discovery-' + i), i * 380);
    }
    if (Sound.silhouetteDiscovery) Sound.silhouetteDiscovery(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '새 단어 발견!', 'crit');
  }
  function flushSilhouetteDiscoveryVfx() {
    if (!pendingSilhouetteDiscoveryVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingSilhouetteDiscoveryVfx;
    pendingSilhouetteDiscoveryVfx = null;
    spawnSilhouetteDiscoveryVfx(queued);
  }
  window.addEventListener('kotoba:silhouette-discovered', (e) => {
    const plan = silhouetteDiscoveryVfxPlan(e && e.detail);
    if (!plan.show) { Sound.reward(); return; }
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingSilhouetteDiscoveryVfx = plan;
      if (dlg && !dlg.__silhouetteDiscoveryVfxHook) {
        dlg.__silhouetteDiscoveryVfxHook = true;
        dlg.addEventListener('close', flushSilhouetteDiscoveryVfx);
      }
      return;
    }
    spawnSilhouetteDiscoveryVfx(plan);
  });
  /*DECK-MILESTONE-VFX-CORE-START*/
  function deckMilestoneVfxPlan(detail) {
    const d = detail || {};
    const count = Math.floor(Number(d.deckCount) || 0);
    if (count < 25 || count % 25 !== 0) return { show: false, arrowRain: false, bursts: 0, deckCount: count };
    const grand = count % 100 === 0;
    return {
      show: true, grand, deckCount: count,
      color: grand ? '#e9b44c' : '#8b5cf6',
      circleSize: grand ? 6.0 : 5.0,
      roseSize: grand ? 1.9 : 1.5,
      arrowRain: grand,
      bursts: grand ? 4 : 3
    };
  }
  /*DECK-MILESTONE-VFX-CORE-END*/
  // Cycle 476: collecting words is the core loop, yet deck-size
  // milestones passed with only the collect card + pitch blip,
  // unlike silhouette discovery (475). Every 25th deck word gets
  // violet circle + rose bursts, gold grand + arrow rain every
  // 100th, card-shuffle applause; queued until dialog/phone
  // closes. Non-milestone registrations stay as before.
  let pendingDeckMilestoneVfx = null;
  function spawnDeckMilestoneVfx(plan) {
    spawnMomentVfx(plan, 'deck-milestone');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'deck-milestone-' + i), i * 380);
    }
    if (Sound.deckMilestone) Sound.deckMilestone(plan.grand);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '단어 수집 마일스톤!', 'crit');
  }
  function flushDeckMilestoneVfx() {
    if (!pendingDeckMilestoneVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingDeckMilestoneVfx;
    pendingDeckMilestoneVfx = null;
    spawnDeckMilestoneVfx(queued);
  }
  function maybeCelebrateDeckMilestone(detail) {
    const plan = deckMilestoneVfxPlan(detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingDeckMilestoneVfx = plan;
      if (dlg && !dlg.__deckMilestoneVfxHook) {
        dlg.__deckMilestoneVfxHook = true;
        dlg.addEventListener('close', flushDeckMilestoneVfx);
      }
      return;
    }
    spawnDeckMilestoneVfx(plan);
  }
  /*DIARY-COMPLETE-VFX-CORE-START*/
  function diaryCompleteVfxPlan(detail) {
    const d = detail || {};
    if (!d.firstCompletion) return { show: false, arrowRain: false, bursts: 0 };
    const count = Math.floor(Number(d.completedCount) || 0);
    const total = Math.floor(Number(d.totalDiaries) || 0);
    const perfect = !!d.perfect;
    const grand = (count > 0 && count % 25 === 0) || (total > 0 && count >= total);
    return {
      show: true, grand, perfect, completedCount: count,
      color: grand ? '#e9b44c' : '#e0657f',
      circleSize: grand ? 6.0 : 5.0,
      roseSize: grand ? 1.9 : 1.5,
      arrowRain: grand || perfect,
      bursts: grand ? 4 : 3
    };
  }
  /*DIARY-COMPLETE-VFX-CORE-END*/
  // Cycle 477: first diary completion (300-diary core reading
  // loop) passed with only reward feedback inside the encounter
  // dialog, unlike codex-quiz completion (474). Rose circle +
  // rose bursts, arrow rain on a perfect score, gold grand
  // every 25th diary / full completion, pencil-and-page
  // applause; queued until the dialog closes. Repeat reviews
  // (+5 XP) never dispatch a celebration.
  let pendingDiaryCompleteVfx = null;
  function spawnDiaryCompleteVfx(plan) {
    spawnMomentVfx(plan, 'diary-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'diary-complete-' + i), i * 380);
    }
    if (Sound.diaryComplete) Sound.diaryComplete(plan.grand, plan.perfect);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '일기 완료!', 'crit');
  }
  function flushDiaryCompleteVfx() {
    if (!pendingDiaryCompleteVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingDiaryCompleteVfx;
    pendingDiaryCompleteVfx = null;
    spawnDiaryCompleteVfx(queued);
  }
  window.addEventListener('kotoba:diary-complete', (e) => {
    const plan = diaryCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingDiaryCompleteVfx = plan;
      if (dlg && !dlg.__diaryCompleteVfxHook) {
        dlg.__diaryCompleteVfxHook = true;
        dlg.addEventListener('close', flushDiaryCompleteVfx);
      }
      return;
    }
    spawnDiaryCompleteVfx(plan);
  });
  /*BEGINNER-TRACK-COMPLETE-VFX-CORE-START*/
  function beginnerTrackCompleteVfxPlan(detail) {
    const d = detail || {};
    const collected = Math.floor(Number(d.collected) || 0);
    const total = Math.floor(Number(d.total) || 0);
    if (!d.completed || total <= 0 || collected < total) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    return {
      show: true, grand: true, collected, total,
      stageTotal: Math.max(0, Math.floor(Number(d.stageTotal) || 0)),
      color: '#e9b44c', circleSize: 6.2, roseSize: 2.0,
      arrowRain: true, bursts: 4
    };
  }
  /*BEGINNER-TRACK-COMPLETE-VFX-CORE-END*/
  // Cycle 478: collecting the final beginner-curriculum word was
  // only a phone toast + reward blip, although it completes the
  // 40-word / five-stage starter course. The engine dispatches
  // only on the incomplete -> complete registration transition,
  // so batch and world paths celebrate once; queued until the
  // phone/dialog closes. Gold grand circle + roses + arrow rain,
  // five-bell applause, haptic and floating label.
  let pendingBeginnerTrackCompleteVfx = null;
  function spawnBeginnerTrackCompleteVfx(plan) {
    spawnMomentVfx(plan, 'beginner-track-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'beginner-track-complete-' + i), i * 380);
    }
    if (Sound.beginnerTrackComplete) Sound.beginnerTrackComplete();
    else Sound.reward();
    haptic([50, 40, 90]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '입문 기초 완성!', 'crit');
  }
  function flushBeginnerTrackCompleteVfx() {
    if (!pendingBeginnerTrackCompleteVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingBeginnerTrackCompleteVfx;
    pendingBeginnerTrackCompleteVfx = null;
    spawnBeginnerTrackCompleteVfx(queued);
  }
  window.addEventListener('kotoba:beginner-track-complete', (e) => {
    const plan = beginnerTrackCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingBeginnerTrackCompleteVfx = plan;
      if (dlg && !dlg.__beginnerTrackCompleteVfxHook) {
        dlg.__beginnerTrackCompleteVfxHook = true;
        dlg.addEventListener('close', flushBeginnerTrackCompleteVfx);
      }
      return;
    }
    spawnBeginnerTrackCompleteVfx(plan);
  });
  /*VENDING-WORDS-COMPLETE-VFX-CORE-START*/
  function vendingWordsCompleteVfxPlan(detail) {
    const d = detail || {};
    const collected = Math.floor(Number(d.collected) || 0);
    const total = Math.floor(Number(d.total) || 0);
    if (total <= 0 || collected < total) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    return {
      show: true, grand: true, collected, total,
      color: '#38bdf8', circleSize: 5.4, roseSize: 1.7,
      arrowRain: true, bursts: 3
    };
  }
  /*VENDING-WORDS-COMPLETE-VFX-CORE-END*/
  // Cycle 479: collecting all eight street-vending words paid
  // nothing and celebrated nothing, unlike shop menu completion.
  // The engine claim is one-time and also fires when the set was
  // finished elsewhere and the vending dialog is opened; queued
  // until the dialog/phone closes. Vending-blue grand circle +
  // roses + arrow rain, coin/can applause, haptic, floating label.
  let pendingVendingWordsCompleteVfx = null;
  function spawnVendingWordsCompleteVfx(plan) {
    spawnMomentVfx(plan, 'vending-words-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'vending-words-complete-' + i), i * 380);
    }
    if (Sound.vendingWordsComplete) Sound.vendingWordsComplete(plan.total);
    else Sound.reward();
    haptic([40, 35, 80]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '자판기 단어 완성!', 'crit');
  }
  function flushVendingWordsCompleteVfx() {
    if (!pendingVendingWordsCompleteVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingVendingWordsCompleteVfx;
    pendingVendingWordsCompleteVfx = null;
    spawnVendingWordsCompleteVfx(queued);
  }
  window.addEventListener('kotoba:vending-words-complete', (e) => {
    const plan = vendingWordsCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingVendingWordsCompleteVfx = plan;
      if (dlg && !dlg.__vendingWordsCompleteVfxHook) {
        dlg.__vendingWordsCompleteVfxHook = true;
        dlg.addEventListener('close', flushVendingWordsCompleteVfx);
      }
      return;
    }
    spawnVendingWordsCompleteVfx(plan);
  });
  /*TIME-WORD-VFX-CORE-START*/
  function timeWordVfxPlan(detail) {
    const d = detail || {};
    const themes = {
      day: '#ffd166', sunset: '#ff8c42', night: '#7b7fd4',
      rain: '#38bdf8', snow: '#bfe9ff', christmas: '#e9b44c'
    };
    if (!themes[d.key]) return { show: false, arrowRain: false, bursts: 0 };
    const grand = d.key === 'christmas';
    return {
      show: true, key: d.key, grand,
      color: themes[d.key],
      circleSize: grand ? 5.6 : 4.6,
      roseSize: grand ? 1.8 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*TIME-WORD-VFX-CORE-END*/
  // Cycle 480: first registration of the six time/weather/season
  // words (朝/夕方/夜/雨/雪/クリスマス) was toast-only (plus a JP
  // voice line), unlike silhouette/deck word moments. The single
  // registerTimeWord funnel dispatches only on a real first
  // registration, so repeats stay quiet. Theme colour per word,
  // christmas grand with arrow rain, sky-chime applause, haptic,
  // floating label; queued while a dialog/phone is open.
  let pendingTimeWordVfx = null;
  function spawnTimeWordVfx(plan) {
    spawnMomentVfx(plan, 'time-word');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'time-word-' + i), i * 380);
    }
    if (Sound.timeWordDiscovery) Sound.timeWordDiscovery(plan.key);
    else Sound.reward();
    haptic(plan.grand ? [45, 40, 85] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '계절 단어 발견!', 'crit');
  }
  function flushTimeWordVfx() {
    if (!pendingTimeWordVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingTimeWordVfx;
    pendingTimeWordVfx = null;
    spawnTimeWordVfx(queued);
  }
  window.addEventListener('kotoba:time-word-discovered', (e) => {
    const plan = timeWordVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingTimeWordVfx = plan;
      if (dlg && !dlg.__timeWordVfxHook) {
        dlg.__timeWordVfxHook = true;
        dlg.addEventListener('close', flushTimeWordVfx);
      }
      return;
    }
    spawnTimeWordVfx(plan);
  });
  /*CONSUMABLE-VFX-CORE-START*/
  function consumableVfxPlan(detail) {
    const d = detail || {};
    const healedPct = Math.max(0, Math.min(1, Number(d.healedPct) || 0));
    const healSp = Math.max(0, Number(d.healSp) || 0);
    const buff = !!d.buff;
    if (healedPct <= 0 && healSp <= 0 && !buff) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const grand = healedPct >= 0.5 || (buff && healedPct >= 0.25);
    return {
      show: true, buff, grand, healedPct,
      color: grand ? '#e9b44c' : (buff ? '#9b7ede' : '#57c785'),
      circleSize: grand ? 5.8 : (buff || healedPct >= 0.25 ? 4.8 : 4.2),
      roseSize: grand ? 1.8 : (buff ? 1.45 : 1.3),
      arrowRain: grand,
      bursts: grand ? 4 : (buff || healedPct >= 0.25 ? 3 : 2)
    };
  }
  /*CONSUMABLE-VFX-CORE-END*/
  // Cycle 473: using a consumable (HUD onigiri, quick potion, bag
  // item) was a toast + reward blip, unlike rest (472) and meal-buff
  // (467). Heal-green / buff-violet circle + rose bursts scaled by
  // the HP actually restored, gulp applause, haptic, floating
  // label; bag use queues until the dialog closes. Return charms
  // and no-effect uses never dispatch, so they stay quiet.
  let pendingConsumableVfx = null;
  function spawnConsumableVfx(plan) {
    spawnMomentVfx(plan, 'consumable-used');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'consumable-used-' + i), i * 380);
    }
    if (Sound.consumableUse) Sound.consumableUse(plan.grand, plan.buff);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '회복 완료!', 'crit');
  }
  function flushConsumableVfx() {
    if (!pendingConsumableVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingConsumableVfx;
    pendingConsumableVfx = null;
    spawnConsumableVfx(queued);
  }
  window.addEventListener('kotoba:consumable-used', (e) => {
    const plan = consumableVfxPlan(e && e.detail);
    if (!plan.show) { Sound.reward(); return; }
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingConsumableVfx = plan;
      if (dlg && !dlg.__consumableVfxHook) {
        dlg.__consumableVfxHook = true;
        dlg.addEventListener('close', flushConsumableVfx);
      }
      return;
    }
    spawnConsumableVfx(plan);
  });
  /*REST-VFX-CORE-START*/
  function restVfxPlan(detail) {
    const d = detail || {};
    const missingPct = Math.max(0, Math.min(1, Number(d.missingPct) || 0));
    const missingSp = Math.max(0, Number(d.missingSp) || 0);
    if (missingPct <= 0 && missingSp <= 0) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const campfire = d.kind === 'campfire';
    const grand = campfire && missingPct >= 0.5;
    return {
      show: true, campfire, grand, missingPct,
      color: campfire ? '#ff8c42' : '#4fc3a1',
      circleSize: grand ? 6.0 : (campfire ? 5.0 : 4.4),
      roseSize: grand ? 1.9 : (campfire ? 1.5 : 1.3),
      arrowRain: grand,
      bursts: grand ? 4 : (campfire || missingPct >= 0.5 ? 3 : 2)
    };
  }
  /*REST-VFX-CORE-END*/
  // Cycle 472: campfire full rest and dungeon spring heal were a
  // toast + reward blip (spring had a ring), unlike meal-buff (467).
  // Fire-orange / spring-teal circle + rose bursts scaled by how
  // much was actually restored, crackle applause, haptic, floating
  // label. Already-full rests stay quiet.
  function spawnRestVfx(kind, missingHp, missingSp) {
    const plan = restVfxPlan({
      kind,
      missingPct: state.maxHp > 0 ? missingHp / state.maxHp : 0,
      missingSp
    });
    if (!plan.show) { Sound.reward(); return; }
    spawnMomentVfx(plan, 'rest-' + kind);
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'rest-' + kind + '-' + i), i * 380);
    }
    if (Sound.restCelebration) Sound.restCelebration(plan.grand, plan.campfire);
    else Sound.reward();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '\ud479 \uc26c\uc5c8\ub2e4!', 'crit');
  }
  /*ARENA-CLEAR-VFX-CORE-START*/
  function arenaClearVfxPlan(detail) {
    const d = detail || {};
    const total = Math.floor(Number(d.total) || 0);
    if (!d.complete || total < 1) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const grand = total >= 8;
    return {
      show: true, total, grand,
      color: grand ? '#e9b44c' : '#ff8fab',
      circleSize: grand ? 6.4 : 5.4,
      roseSize: grand ? 1.9 : 1.6,
      arrowRain: true,
      bursts: grand ? 4 : 3
    };
  }
  /*ARENA-CLEAR-VFX-CORE-END*/
  // Cycle 428: scramble arena clear was toast + levelUp blip + one
  // ring despite being the headline world-combat clear. Gold/pink
  // circle + rose + arrow rain bursts, fanfare applause, haptic,
  // floating label; 8+ mob arenas go grand.
  function spawnArenaClearVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'arena-clear');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'arena-clear-' + i), i * 380);
    }
    if (Sound.arenaClear) Sound.arenaClear(plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [60, 40, 60, 40, 120] : [50, 40, 90]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.8, state.player.z),
      '아레나 제패!', 'crit');
  }
  /*BOSS-DEFEAT-VFX-CORE-START*/
  function bossDefeatVfxPlan(detail) {
    const d = detail || {};
    const floor = Math.max(0, Math.floor(Number(d.floor) || 0));
    if (!d.defeated || floor < 1) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const finalFloors = {
      shibuya: 20, fushimi: 15, dotonbori: 15, okinawa: 12,
      sapporo: 15, sumida: 10, meiji: 10
    };
    const final = finalFloors[d.dungeonId] === floor;
    const overlord = d.overlord === true;
    const repeat = d.firstToday === false;
    const grand = final && !repeat;
    return {
      show: true, floor, final, overlord, repeat, grand,
      color: grand ? '#e9b44c' : (repeat ? '#9b8ec4' : '#b388ff'),
      circleSize: grand ? 7.2 : (repeat ? 4.8 : 6.0),
      roseSize: grand ? 2.1 : (repeat ? 1.3 : 1.8),
      arrowRain: !repeat,
      bursts: grand ? 4 : (repeat ? 2 : 3)
    };
  }
  /*BOSS-DEFEAT-VFX-CORE-END*/
  // Cycle 429: dungeon boss defeat was one generic celebration plus
  // a levelUp blip, weaker than room clears and arena clears. Final
  // dungeon bosses now get the grand treatment; same-day repeats stay
  // smaller so farming does not spam the full fanfare.
  function spawnBossDefeatVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'boss-defeat');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'boss-defeat-' + i), i * 380);
    }
    if (Sound.bossDefeat) Sound.bossDefeat(plan.grand, plan.repeat);
    else Sound.levelUp();
    haptic(plan.grand ? [70, 40, 70, 40, 140] : (plan.repeat ? [35, 30, 60] : [55, 40, 100]));
    spawnFloatingText(new THREE.Vector3(state.player.x, 3.0, state.player.z),
      plan.overlord ? '시부야 해방!' : (plan.final ? '던전 완전 제패!' : '보스 격파!'), 'crit');
  }
  /*SEAL-PURGE-VFX-CORE-START*/
  function sealPurgeVfxPlan(detail) {
    const d = detail || {};
    const pct = Math.max(0, Math.min(100, Number(d.pct) || 0));
    if (!d.complete || pct < 72) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const repeat = d.firstToday === false;
    const grand = !repeat && pct >= 90;
    return {
      show: true, pct, repeat, grand,
      color: grand ? '#e9b44c' : (repeat ? '#9fb7c9' : '#4dd0c4'),
      circleSize: grand ? 7.0 : (repeat ? 4.8 : 6.0),
      roseSize: grand ? 2.0 : (repeat ? 1.3 : 1.8),
      arrowRain: !repeat,
      bursts: grand ? 4 : (repeat ? 2 : 3)
    };
  }
  /*SEAL-PURGE-VFX-CORE-END*/
  // Cycle 438: seal purge completion was a parry blip + toast only,
  // weaker than boss/arena clears. Full clears get teal/gold bursts;
  // same-day repeats stay smaller.
  function spawnSealPurgeVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'seal-purge');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'seal-purge-' + i), i * 380);
    }
    if (Sound.sealPurge) Sound.sealPurge(plan.grand, plan.repeat);
    else Sound.levelUp();
    haptic(plan.grand ? [65, 40, 65, 40, 130] : (plan.repeat ? [35, 30, 60] : [55, 40, 100]));
    spawnFloatingText(new THREE.Vector3(state.player.x, 3.0, state.player.z),
      '봉인 정화 완료!', 'crit');
  }
  /*BOSS-PARRY-VFX-CORE-START*/
  function bossParryVfxPlan(detail) {
    const d = detail || {};
    if (!d.success || d.defeated) {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const perfect = !!d.perfect;
    const decayed = !!d.decayed;
    const grand = perfect && !decayed;
    return {
      show: true, perfect, decayed, grand,
      color: grand ? '#e9b44c' : (decayed ? '#9fb7c9' : '#8fb4c2'),
      circleSize: grand ? 6.4 : (decayed ? 4.4 : 5.4),
      roseSize: grand ? 1.9 : (decayed ? 1.2 : 1.6),
      arrowRain: grand,
      bursts: grand ? 3 : (decayed ? 1 : 2)
    };
  }
  /*BOSS-PARRY-VFX-CORE-END*/
  // Cycle 439: boss parry success was a blip + toast/ring only,
  // weaker than room clears and boss defeats. Perfect parries get
  // gold + arrow rain; decayed repeats stay restrained, and a killing
  // parry yields to the boss-defeat celebration instead of stacking.
  function spawnBossParryVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'boss-parry');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'boss-parry-' + i), i * 380);
    }
    if (Sound.bossParry) Sound.bossParry(plan.perfect, plan.decayed);
    else Sound.parryOk();
    haptic(plan.grand ? [55, 35, 55, 35, 110]
      : (plan.decayed ? [30, 25, 50] : [45, 35, 80]));
    spawnFloatingText(new THREE.Vector3(state.player.x, 3.0, state.player.z),
      plan.perfect ? '완벽한 패링!' : '패링 성공!', 'crit');
  }
  /*COMBO-MILESTONE-VFX-CORE-START*/
  function comboMilestoneVfxPlan(combo, lastCelebrated) {
    const c = Math.floor(Number(combo) || 0);
    const last = Math.floor(Number(lastCelebrated) || 0);
    const marks = [10, 20, 30, 50, 75, 100];
    let milestone = 0;
    for (const m of marks) if (c >= m) milestone = m;
    if (c > 100) milestone = Math.floor(c / 50) * 50;
    if (!milestone || milestone <= last) {
      return { show: false, milestone, arrowRain: false, bursts: 0 };
    }
    const grand = milestone >= 30;
    return {
      show: true, milestone, grand,
      color: grand ? '#e9b44c' : (milestone >= 20 ? '#ff8a65' : '#ffb74d'),
      circleSize: grand ? 6.6 : 5.4,
      roseSize: grand ? 2.0 : 1.6,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*COMBO-MILESTONE-VFX-CORE-END*/
  // Cycle 440: combo milestones (10/20/30/50/75/100+) only popped
  // the HUD counter, so sustained combat had no celebration beat.
  // updateHudBars is the single funnel every combo increment path
  // passes through; lastComboCelebrated prevents repeat firing and
  // resets when the combo drops.
  let lastComboCelebrated = 0;
  function spawnComboMilestoneVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'combo-milestone');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'combo-milestone-' + i), i * 380);
    }
    if (Sound.comboMilestone) Sound.comboMilestone(plan.milestone);
    haptic(plan.grand ? [55, 35, 55, 35, 110] : [45, 35, 80]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 3.0, state.player.z),
      plan.milestone + ' COMBO!', 'crit');
  }
  /*QUEST-PROGRESS-VFX-CORE-START*/
  function questProgressVfxPlan(kind) {
    if (kind !== 'clue' && kind !== 'delivery') {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const delivery = kind === 'delivery';
    return {
      show: true, kind, delivery,
      color: delivery ? '#ffb74d' : '#4fc3f7',
      circleSize: delivery ? 5.6 : 5.0,
      roseSize: delivery ? 1.7 : 1.5,
      arrowRain: delivery,
      bursts: delivery ? 3 : 2
    };
  }
  /*QUEST-PROGRESS-VFX-CORE-END*/
  // Cycle 430: quest clue-found and delivery-success were toast +
  // levelUp blip only, unlike quest completion. Delivery (quiz-gated)
  // gets the bigger treatment; clue visits stay smaller.
  function spawnQuestProgressVfx(plan) {
    if (!plan || !plan.show) return;
    spawnMomentVfx(plan, 'quest-progress');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'quest-progress-' + i), i * 380);
    }
    if (Sound.questProgress) Sound.questProgress(plan.delivery);
    else Sound.levelUp();
    haptic(plan.delivery ? [45, 35, 80] : [35, 30, 55]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.8, state.player.z),
      plan.delivery ? '배달 성공!' : '단서 발견!', 'crit');
  }
  /*LEVEL-TEST-COMPLETE-VFX-CORE-START*/
  function levelTestCompleteVfxPlan(detail) {
    const d = detail || {};
    const pct = Number(d.pct);
    if (!Number.isFinite(pct)) return { show: false, arrowRain: false, bursts: 0 };
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    const repeat = d.fullReward === false;
    const grand = !repeat && clamped >= 85;
    return {
      show: true, pct: clamped, jlpt: d.jlpt || '', repeat, grand,
      color: repeat ? '#90a4ae' : (grand ? '#e9b44c'
        : (clamped >= 65 ? '#b197fc' : (clamped >= 40 ? '#4dabf7' : '#2ec4b6'))),
      circleSize: grand ? 5.4 : 4.6,
      roseSize: grand ? 1.7 : 1.4,
      arrowRain: grand,
      bursts: grand ? 3 : 2
    };
  }
  /*LEVEL-TEST-COMPLETE-VFX-CORE-END*/
  // Cycle 431: level-test completion was a result card + levelUp
  // blip only, unlike review-session/quest/chest moments, even
  // though it sets the recommended JLPT difficulty. Queue while
  // the result dialog covers the world; play tier-coloured circle
  // + rose (gold + arrow rain at N2 band, muted on same-day
  // retakes), applause, haptic and floating label on close.
  let pendingLevelTestVfx = null;
  function spawnLevelTestCompleteVfx(plan) {
    spawnMomentVfx(plan, 'level-test-complete');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'level-test-complete-' + i), i * 380);
    }
    if (Sound.levelTestComplete) Sound.levelTestComplete(plan.grand);
    else Sound.levelUp();
    haptic(plan.grand ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      '레벨 테스트 완료!', 'crit');
  }
  function flushLevelTestVfx() {
    if (!pendingLevelTestVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingLevelTestVfx;
    pendingLevelTestVfx = null;
    spawnLevelTestCompleteVfx(queued);
  }
  window.addEventListener('kotoba:level-test-complete', (e) => {
    const plan = levelTestCompleteVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingLevelTestVfx = plan;
      if (dlg && !dlg.__levelTestVfxHook) {
        dlg.__levelTestVfxHook = true;
        dlg.addEventListener('close', flushLevelTestVfx);
      }
      return;
    }
    spawnLevelTestCompleteVfx(plan);
  });
  /*STREAK-PROTECTION-VFX-CORE-START*/
  function streakProtectionVfxPlan(detail) {
    const d = detail || {};
    if (d.kind !== 'repair' && d.kind !== 'freeze') {
      return { show: false, arrowRain: false, bursts: 0 };
    }
    const days = Math.max(0, Math.floor(Number(d.days) || 0));
    const repair = d.kind === 'repair';
    return {
      show: true, kind: d.kind, days, repair, grand: repair,
      color: repair ? '#e9b44c' : '#74c0fc',
      circleSize: repair ? 5.2 : 4.4,
      roseSize: repair ? 1.65 : 1.3,
      arrowRain: repair,
      bursts: repair ? 3 : 2
    };
  }
  /*STREAK-PROTECTION-VFX-CORE-END*/
  // Cycle 432: streak repair/freeze protection was toast-only, and
  // a simultaneous level-up swallowed it entirely through the old
  // else-if chain. Repair is a rare recovery (gold + arrow rain),
  // freeze use is calmer ice blue; both queue behind dialogs/phone
  // and play at the player on close, with applause and haptics.
  let pendingStreakProtectionVfx = null;
  function spawnStreakProtectionVfx(plan) {
    spawnMomentVfx(plan, 'streak-protection');
    for (let i = 1; i < plan.bursts; i++) {
      setTimeout(() => spawnMomentVfx(plan, 'streak-protection-' + i), i * 380);
    }
    if (Sound.streakProtection) Sound.streakProtection(plan.repair);
    else Sound.levelUp();
    haptic(plan.repair ? [50, 40, 90] : [35, 30, 60]);
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z),
      plan.repair ? '스트릭 복구 완료!' : '스트릭 보호권 사용!', 'crit');
  }
  function flushStreakProtectionVfx() {
    if (!pendingStreakProtectionVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingStreakProtectionVfx;
    pendingStreakProtectionVfx = null;
    spawnStreakProtectionVfx(queued);
  }
  function queueStreakProtectionVfx(plan) {
    if (!plan || !plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingStreakProtectionVfx = plan;
      if (dlg && !dlg.__streakProtectionVfxHook) {
        dlg.__streakProtectionVfxHook = true;
        dlg.addEventListener('close', flushStreakProtectionVfx);
      }
      return;
    }
    spawnStreakProtectionVfx(plan);
  }
  function flushDungeonRewardVfx() {
    if (!pendingDungeonRewardVfx) return;
    if (celebrationModalOpen()) return;
    const queued = pendingDungeonRewardVfx;
    pendingDungeonRewardVfx = null;
    spawnDungeonRewardVfx(queued);
  }
  window.addEventListener('kotoba:dungeon-reward', (e) => {
    const plan = dungeonRewardVfxPlan(e && e.detail);
    if (!plan.show) return;
    const dlg = document.querySelector('dialog[open]');
    const modalOpen = !!dlg
      || (phoneModal && !phoneModal.classList.contains('hidden'));
    if (modalOpen) {
      pendingDungeonRewardVfx = plan;
      if (dlg && !dlg.__dungeonRewardVfxHook) {
        dlg.__dungeonRewardVfxHook = true;
        dlg.addEventListener('close', flushDungeonRewardVfx);
      }
      return;
    }
    spawnDungeonRewardVfx(plan);
  });

  // Element (fire/ice/thunder/wind) is auto-selected from the nearest
  // enemy's weakness at attack time — no manual element buttons in the HUD.
  // Cycle 62: `weak` is the element to attack with in EVERY mode, so
  // auto-select, the 弱 label/badge, blade color and BREAK all agree.
  function autoSelectElement() {
    let wantIdx = -1;
    if (state.mode === 'boss' && state.boss.hp > 0) {
      const weakId = Data.elements[state.boss.weakIdx].id;
      wantIdx = Data.elements.findIndex((el) => el.id === weakId);
    } else if (state.mode === 'world' && state.enemies.length > 0) {
      let best = null, bestD = 7.0;
      for (const e of state.enemies) {
        const d = Math.hypot(e.x - state.player.x, e.z - state.player.z);
        if (d < bestD) { bestD = d; best = e; }
      }
      if (best) wantIdx = Data.elements.findIndex((el) => el.id === best.weak);
    } else if (state.mode === 'outskirts' && window.ShibuyaOutskirts && window.ShibuyaOutskirts.findNearestMob) {
      const m = window.ShibuyaOutskirts.findNearestMob(state.player.x, state.player.z, 7.0);
      if (m) wantIdx = Data.elements.findIndex((el) => el.id === m.def.weak);
    } else if (state.mode === 'dungeon' && window.ShibuyaDungeon && window.ShibuyaDungeon.findNearestMob) {
      const m = window.ShibuyaDungeon.findNearestMob(state.player.x, state.player.z, 7.0);
      if (m) wantIdx = Data.elements.findIndex((el) => el.id === m.def.weak);
    }
    if (wantIdx >= 0 && wantIdx !== state.selectedElemIdx) {
      state.selectedElemIdx = wantIdx;
      const el = Data.elements[wantIdx];
      if (hero && hero.bladeMat) {
        hero.bladeMat.color.setHex(el.color);
        hero.bladeMat.emissive.setHex(el.color);
      }
      if (hero && hero.slashArcMat) hero.slashArcMat.color.setHex(el.color);
      spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z), `${el.kanji} ${el.label} 자동 선택`, 'break');
    }
    return Data.elements[state.selectedElemIdx];
  }

  function renderKotobaDock() {
    kotobaDock.innerHTML = '';
    if (state.mode === 'purge') {
      kotobaDock.style.display = '';
      Data.purgeSlots.forEach((slot, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'k-slot' + (state.selectedPurgeIdx === idx ? ' active' : '');
        b.innerHTML = `<span class="k-kanji">${slot.kanji}</span><span class="k-sub">${slot.label}</span>`;
        b.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          state.selectedPurgeIdx = idx;
          Sound.ui();
          renderKotobaDock();
        });
        kotobaDock.appendChild(b);
      });
    } else {
      // No element buttons: element auto-selects from enemy weakness.
      kotobaDock.style.display = 'none';
    }
  }

  const hudLvEl = document.getElementById('hud-lv');
  const hudStreakEl = document.getElementById('hud-streak');
  const hudStampsEl = document.getElementById('hud-stamps');
  const hudAvatarSlot = document.getElementById('hud-avatar-slot');
  const hudXpFill = document.getElementById('bar-xp');
  const phoneBadge = document.getElementById('phone-badge');

  const levelUpBanner = document.getElementById('levelup-banner');
  const levelUpBannerDwell = registerVisibleDwellTimer(() => {
    if (levelUpBanner) levelUpBanner.classList.add('hidden');
  });
  function showLevelUpBanner(level, title, eyebrow) {
    if (!levelUpBanner) return;
    const eyebrowEl = levelUpBanner.querySelector('.levelup-eyebrow');
    if (eyebrowEl) eyebrowEl.textContent = eyebrow || 'LEVEL UP!';
    document.getElementById('levelup-lv').textContent = 'LV.' + level;
    document.getElementById('levelup-title').textContent = title || '';
    levelUpBanner.classList.remove('hidden');
    levelUpBanner.style.animation = 'none';
    void levelUpBanner.offsetWidth;
    levelUpBanner.style.animation = '';
    levelUpBannerDwell.start(1900);
  }

  function handleStudyReward(res, customMsg, toastOpts) {
    if (!res) return;
    if (Study) {
      state.yen = Study.profile.yen;
      state.purifiedPct = Study.profile.purifiedPct;
    }
    if (res.leveledUp) {
      // Cycle 14: level-up is the core reward moment — banner + pooled
      // particle volleys + staggered rings + haptic, all on one frame.
      // Cycle 442: fanfare+applause sound and moment VFX bursts.
      spawnPlayerLevelUpVfx(playerLevelUpVfxPlan(res.newLevel));
      showLevelUpBanner(res.newLevel, Study.getLevelTitle(res.newLevel));
      haptic([35, 45, 35]);
      spawnHitParticles(state.player.x, 1.3, state.player.z, 0xe9b44c, 42, 5.4);
      spawnHitParticles(state.player.x, 0.8, state.player.z, 0x8fb4c2, 28, 4.2);
      spawnHitParticles(state.player.x, 1.8, state.player.z, 0xd96c75, 22, 3.4);
      spawnShockRing(new THREE.Vector3(state.player.x, 0.5, state.player.z), 0xe9b44c, 10.0);
      spawnCelebrationVfx('levelup'); // cycle 374
      setTimeout(() => spawnShockRing(new THREE.Vector3(state.player.x, 0.5, state.player.z), 0x8fb4c2, 7.0), 180);
      setTimeout(() => spawnShockRing(new THREE.Vector3(state.player.x, 0.5, state.player.z), 0xe9b44c, 13.0), 360);
    } else if (customMsg && !res.streakRepaired
      && !(res.streakInfo && res.streakInfo.freezeUsed)) {
      showToast(customMsg, undefined, toastOpts);
    }
    // Cycle 432: handle streak protection independently so a
    // simultaneous level-up cannot swallow the recovery/freeze
    // moment; delay only its toast/VFX until the banner clears.
    const protectionPlan = streakProtectionVfxPlan({
      kind: res.streakRepaired ? 'repair'
        : (res.streakInfo && res.streakInfo.freezeUsed ? 'freeze' : ''),
      days: Study && Study.profile ? Study.profile.streakDays : 0
    });
    if (protectionPlan.show) {
      const announceProtection = () => {
        showToast(protectionPlan.repair
          ? `스트릭 복구 완료! 연속 ${protectionPlan.days}일 기록을 되찾았습니다.`
          : `스트릭 보호권 사용! 연속 ${protectionPlan.days}일 유지`);
        queueStreakProtectionVfx(protectionPlan);
      };
      if (res.leveledUp) setTimeout(announceProtection, 2300);
      else announceProtection();
    }
    // Cycle 38: purification tier-up and level-up stamp bonus get
    // their own delayed toast so they are not swallowed by the
    // banner/custom message above.
    if (res.purificationTierUp) {
      const purTier = res.purificationTierUp;
      setTimeout(() => {
        showToast(`정화 ${purTier}단계 달성! 스탬프 +5, ¥3,000`);
        spawnPurificationVfx(purificationVfxPlan(purTier));
      }, 2100);
    } else if (res.leveledUp && res.levelUpStamps) {
      setTimeout(() => showToast(`레벨업 보상 스탬프 +${res.levelUpStamps}`), 2100);
    }
    updateHudBars();
  }

  // Cycle 16 pet-bond level-up celebration: banner + pooled particles
  // at the pet + jump + bond voice line (feed/cheer recordings reused).
  // Small gains stay silent here; callers toast them where relevant.
  window.addEventListener('kotoba:pet-bond', (e) => {
    const d = e && e.detail;
    if (!d || !d.leveledUp) return;
    spawnPetBondVfx(petBondVfxPlan(d.level));
    showLevelUpBanner(d.level, d.level >= 6 ? '왕왕이 유대 · 언령 파트너' : '왕왕이 유대 레벨 업', 'PET BOND UP!');
    haptic([30, 40, 30]);
    if (petPos) {
      if (petPos.y <= 0.05) petPos.vy = 6.5;
      spawnHitParticles(petPos.x, 1.1, petPos.z, 0xff8fab, 30, 3.6);
      spawnHitParticles(petPos.x, 0.7, petPos.z, 0xe9b44c, 18, 2.8);
      spawnShockRing(new THREE.Vector3(petPos.x, 0.4, petPos.z), 0xff8fab, 4.2);
      spawnFloatingText(new THREE.Vector3(petPos.x, 2.0, petPos.z), `♥ 유대 Lv.${d.level}`, 'break');
    }
    if (window.ShibuyaPet && window.ShibuyaPet.speakLine) {
      window.ShibuyaPet.speakLine('bond', { duration: 4.5 });
    }
    updatePetBondLabel();
  });
  function updatePetBondLabel() {
    const el = document.getElementById('pet-bond-label');
    if (!el || !Study || !Study.getPetBond) return;
    const b = Study.getPetBond();
    el.textContent = `♥ 유대 Lv.${b.level} · ${b.pts}pt${b.nextAt ? ` (다음까지 ${b.toNext})` : ' MAX'}`;
  }

  function getActiveWardrobeItemId() {
    if (!Study || !Study.profile || !Study.profile.wardrobe) return null;
    const w = Study.profile.wardrobe;
    return w.activeItemId || Object.values(w.equipped || {}).find(Boolean) || null;
  }
  function getEquippedWardrobeItemIds() {
    if (Study && Study.getEquippedCostumeIds) return Study.getEquippedCostumeIds();
    const id = getActiveWardrobeItemId();
    return id ? [id] : [];
  }

  function syncPetAppearance(playJoy) {
    if (!Study || !shibaPet) return;
    const breed = Study.profile.activeCharacter || 'shiba';
    const itemIds = getEquippedWardrobeItemIds();
    const changed = shibaPet.setAppearance
      ? shibaPet.setAppearance(breed, itemIds)
      : (shibaPet.setBreed && shibaPet.setBreed(breed));
    if (changed && playJoy && typeof petJoyTimer === 'number') {
      petJoyTimer = 1.0;
    }
  }

  // Cycle 61: active-buff chips. Buffs used to be invisible outside
  // the RPG hub banner, so remaining time/expiry went unnoticed in
  // combat. Chips show stat + m:ss (red under 30s), refreshed on a
  // 0.5s tick throttle with a string cache (cycle 43 DOM lesson);
  // a buff expiring while playing toasts once.
  const hudBuffsEl = document.getElementById('hud-buffs');
  let hudBuffsHtml = null;
  let hudHadBuff = false;
  function fmtBuffTime(sec) {
    const m = Math.floor(sec / 60);
    return m + ':' + String(sec % 60).padStart(2, '0');
  }
  function updateBuffHud() {
    if (!hudBuffsEl) return;
    const chips = [];
    const b = window.KotobaRpg && window.KotobaRpg.getBuffHudState
      ? window.KotobaRpg.getBuffHudState() : null;
    if (b && b.atkPct) {
      chips.push(`<span class="buff-chip${b.atkRemainingSec <= 30 ? ' ending' : ''}" title="${String(b.name).replace(/"/g, '&quot;')}">공격 +${b.atkPct}% ${fmtBuffTime(b.atkRemainingSec)}</span>`);
    }
    if (b && b.dropPct) {
      chips.push(`<span class="buff-chip drop${b.dropRemainingSec <= 30 ? ' ending' : ''}" title="${String(b.name).replace(/"/g, '&quot;')}">드롭 +${b.dropPct}% ${fmtBuffTime(b.dropRemainingSec)}</span>`);
    }
    const pet = window.ShibuyaPet && window.ShibuyaPet.getState ? window.ShibuyaPet.getState() : null;
    if (pet && pet.feedBuffTimer > 0) {
      const sec = Math.ceil(pet.feedBuffTimer);
      chips.push(`<span class="buff-chip pet${sec <= 30 ? ' ending' : ''}" title="왕왕이 먹이 버프">펫 +30% ${fmtBuffTime(sec)}</span>`);
    }
    const html = chips.join('');
    if (html !== hudBuffsHtml) {
      hudBuffsHtml = html;
      hudBuffsEl.innerHTML = html;
      hudBuffsEl.classList.toggle('hidden', !html);
    }
    const hasBuff = !!(b && (b.atkPct || b.dropPct));
    if (hudHadBuff && !hasBuff && state.mode !== 'title' && !state.dead) {
      showToast('버프가 끝났어요. 필요하면 다시 먹어 주세요!');
    }
    hudHadBuff = hasBuff;
  }

  function updateHudBars() {
    const isCombatMode = state.mode === 'boss' || state.mode === 'purge' || state.mode === 'outskirts' || state.mode === 'dungeon' || state.enemies.length > 0;
    const isPeacefulExplore = !isCombatMode;
    hudLayer.classList.toggle('explore-hud', isPeacefulExplore);
    hudLayer.classList.toggle('purge-hud', state.mode === 'purge');
    if (hero && hero.katanaGroup) {
      hero.katanaGroup.visible = !isPeacefulExplore;
    }

    if (window.KotobaRpg) {
      const st = window.KotobaRpg.getComputedStats();
      state.maxHp = st.maxHp || 100;
      state.spRegenMult = st.spRegenMult || 1;
      if (state.hp > state.maxHp) state.hp = state.maxHp;
      if (hero && hero.blade && hero.blade.material && st.weapon) {
        hero.blade.material.color.setHex(st.weapon.color || 0x8fb4c2);
      }
    }

    if (Study) {
      state.yen = Study.profile.yen;
      state.purifiedPct = Study.profile.purifiedPct;
      if (hudLvEl) hudLvEl.textContent = 'LV.' + Study.profile.level;
      if (hudStreakEl) hudStreakEl.innerHTML = `${ico('flame')}${Study.profile.streakDays}일`;
      if (hudStampsEl) hudStampsEl.innerHTML = `${ico('paw')}${Study.profile.stamps}`;
      setGauge(hudXpFill, Study.xpProgress(Study.profile.xp, Study.profile.level));
      if (hudAvatarSlot) hudAvatarSlot.innerHTML = Study.renderShibaAvatarHtml(36, 'hud-shiba');
      syncPetAppearance(false);
      if (phoneBadge) {
        // Cycle 543: badge = important alerts only (claimable
        // rewards + streak repair). Counting the review session
        // kept it at "9+" forever; collection/backlog never badges.
        const total = Study.getImportantAlertCount
          ? Study.getImportantAlertCount()
          : Study.getTodayQuests().filter((q) => q.done && !q.claimed).length;
        phoneBadge.textContent = total > 9 ? '9+' : String(total);
        phoneBadge.classList.toggle('hidden', total === 0);
      }
    }
    setGauge(barHp, (state.hp / state.maxHp) * 100);
    setGauge(barSp, (state.sp / state.maxSp) * 100);
    setGauge(barOugi, state.ougi);
    hudYen.textContent = '¥' + state.yen.toLocaleString();
    ougiPct.textContent = Math.floor(state.ougi) + '%';
    btnOugi.classList.toggle('ready', state.ougi >= 100);

    // Cycle 25: low-HP warning + quick-potion affordance.
    const lowHp = state.maxHp > 0 && state.hp / state.maxHp <= 0.3 && state.mode !== 'title';
    if (lowHpVignette) lowHpVignette.classList.toggle('hidden', !lowHp || state.dead);
    const potionBtn = document.getElementById('btn-item-potion');
    if (potionBtn) {
      const rpgLoaded = !!(window.KotobaRpg && window.KotobaRpg.getInventoryList);
      const healingList = rpgLoaded ? getOwnedHealingList() : [];
      const totalRecovery = healingList.reduce((s, it) => s + (it.count || 0), 0);
      const hpFull = state.maxHp > 0 && state.hp >= state.maxHp;
      potionBtn.classList.toggle('low-hp', lowHp && totalRecovery > 0);
      potionBtn.disabled = rpgLoaded && (totalRecovery <= 0 || hpFull);
      const lbl = document.getElementById('potion-lbl');
      if (lbl) {
        lbl.textContent = totalRecovery > 0 ? `회복 ×${totalRecovery}` : '회복';
      }
    }

    if (state.combo > 0) {
      comboBox.classList.remove('hidden');
      if (comboNum.textContent !== String(state.combo)) {
        comboBox.classList.remove('pop');
        void comboBox.offsetWidth;
        comboBox.classList.add('pop');
      }
      comboNum.textContent = state.combo;
      comboLbl.textContent = state.combo >= 5 ? 'BREAK!' : 'HIT';
      const comboPlan = comboMilestoneVfxPlan(state.combo, lastComboCelebrated);
      if (comboPlan.show) {
        lastComboCelebrated = comboPlan.milestone;
        spawnComboMilestoneVfx(comboPlan);
      }
    } else {
      lastComboCelebrated = 0;
      comboBox.classList.add('hidden');
    }
    updateBuffHud();
  }

  function resolveWorldCollision(nx, nz, prev) {
    if (useOsmWorld && window.ShibuyaMap) {
      // Radius 0.62 (was 1.15): the old disc blocked alleys/sidewalks
      // that visually fit and left a 0.73m cushion in front of facades.
      return window.ShibuyaMap.resolveCollision(nx, nz, 0.62, prev);
    }
    const bound = 42;
    let x = Math.max(-bound, Math.min(bound, nx));
    let z = Math.max(-bound, Math.min(bound, nz));
    for (const c of colliders) {
      if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        const dist = Math.hypot(dx, dz);
        if (dist < c.r && dist > 0.001) {
          x = c.x + (dx / dist) * c.r;
          z = c.z + (dz / dist) * c.r;
        }
      } else if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ) {
        const dL = Math.abs(x - c.minX), dR = Math.abs(c.maxX - x);
        const dT = Math.abs(z - c.minZ), dB = Math.abs(c.maxZ - z);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) x = c.minX;
        else if (m === dR) x = c.maxX;
        else if (m === dT) z = c.minZ;
        else z = c.maxZ;
      }
    }
    return { x, z };
  }

  // Cycle 676: floating text/VFX must report the clamped amount
  // actually restored, not the requested amount (ramen/rest pass
  // 999/9999 for a full heal and used to display HP +9999; an
  // SP-only heal displayed HP +0). Pure for stub tests.
  /*ACTUAL-HEAL-CORE-START*/
  function actualHealAmounts(hp, maxHp, sp, maxSp, hpAmt, spAmt) {
    const clampAmt = (cur, max, amt) => Math.max(0,
      Math.min(Math.max(0, (Number(max) || 0) - (Number(cur) || 0)),
        Math.max(0, Number(amt) || 0)));
    return {
      hp: clampAmt(hp, maxHp, hpAmt),
      sp: clampAmt(sp, maxSp, spAmt)
    };
  }
  /*ACTUAL-HEAL-CORE-END*/
  // Cycle 677: ghost-click guard for freshly rendered choice
  // buttons (dialogue/parry), mirroring study-ui quizOptionClickAllowed.
  /*CHOICE-CLICK-CORE-START*/
  function choiceClickAllowed(openedAtMs, nowMs, detail, armed) {
    if ((Number(nowMs) || 0) - (Number(openedAtMs) || 0) < 450) return false;
    return detail === 0 || !!armed;
  }
  /*CHOICE-CLICK-CORE-END*/
  // Cycle 726: sequential chip picks (chant strip / ougi modal)
  // had no repeat guard on a wrong chip: a double-tap (or second
  // finger) on the same wrong token at the same slot counted the
  // wrong pick twice -- chant time penalty twice, ougi pending
  // fail + decayed reward twice -- for one unchosen mistake.
  // Same slot+token inside the 450ms ghost window is one pick;
  // a different token, a later slot, or a deliberate re-tap after
  // the window still counts.
  /*CHIP-PICK-CORE-START*/
  function chipPickRepeatDecision(lastKey, lastAtMs, key, nowMs) {
    if (!lastKey || lastKey !== key) return 'count';
    return (Number(nowMs) || 0) - (Number(lastAtMs) || 0) < 450
      ? 'ignore-repeat' : 'count';
  }
  /*CHIP-PICK-CORE-END*/
  // Cycle 686: two-tap confirms (save import overwrite / restore)
  // armed and confirmed on the same button with no dwell, so one
  // double-tap (or a focused-button Enter bounce after paste/drop
  // arming) overwrote the save before the "정말" label was read.
  /*CONFIRM-TAP-CORE-START*/
  function confirmTapAllowed(armedAtMs, nowMs) {
    return (Number(nowMs) || 0) - (Number(armedAtMs) || 0) >= 600;
  }
  /*CONFIRM-TAP-CORE-END*/
  function healPlayer(hpAmt, spAmt) {
    const actual = actualHealAmounts(state.hp, state.maxHp,
      state.sp, state.maxSp, hpAmt, spAmt);
    if (actual.hp >= 20) spawnCelebrationVfx('heal'); // cycle 374
    state.hp += actual.hp;
    state.sp += actual.sp;
    const parts = [];
    if (actual.hp > 0) parts.push(`HP +${Math.round(actual.hp)}`);
    if (actual.sp > 0) parts.push(`SP +${Math.round(actual.sp)}`);
    if (parts.length) {
      spawnFloatingText(new THREE.Vector3(state.player.x, 2.3, state.player.z),
        parts.join(' · '), 'break');
    }
    updateHudBars();
    return actual;
  }

  // --- GROWTH / COMBAT CONTRACT (cycle 44) ---
  // One slash base (quest-system slashBase = ATK + 6), one facing rule
  // (dot >= 0.12, point-blank 1.5m ignores facing), NG+ enemy scale
  // from quest-system. Dungeon/outskirts apply the same numbers in
  // their playerAttack; world/boss use them here.
  function enemyScale() {
    return window.KotobaRpg && window.KotobaRpg.getEnemyScale
      ? window.KotobaRpg.getEnemyScale() : { cycle: 0, hpMult: 1, atkMult: 1 };
  }
  function combatStats() {
    return window.KotobaRpg && window.KotobaRpg.getComputedStats
      ? window.KotobaRpg.getComputedStats()
      : { atk: 18, slashBase: 24, critChance: 0.08 };
  }
  function slashFacingOk(dx, dz, dist) {
    if (dist <= 1.5) return true;
    const fx = Math.sin(state.player.yaw), fz = Math.cos(state.player.yaw);
    return (dx * fx + dz * fz) / Math.max(0.001, dist) >= 0.12;
  }
  function slashDamage(stats, isWeak, isCrit, finisherMult, staggerMult) {
    return Math.max(4, Math.round((stats.slashBase || stats.atk + 6)
      * (isWeak ? 1.5 : 1.0) * (isCrit ? 1.45 : 1.0)
      * (finisherMult || 1.0) * (staggerMult || 1.0)));
  }
  // Seated rest (cycle 44): one sit restores at most 25% of max HP and
  // never past 50% — benches are time-passing + first aid, full heals
  // stay on food/ramen/NPC/pad economy paths. Pure for stub tests.
  function seatedHealStep(hp, maxHp, budget, dt) {
    const cap = maxHp * 0.5;
    if (hp >= cap || budget <= 0) return { hp, budget };
    const heal = Math.min(dt * 3, budget, cap - hp);
    return { hp: hp + heal, budget: budget - heal };
  }

  // Cycle 25: unified death loop. Every damage path (world / boss /
  // parry fail / dungeon / outskirts) funnels here, so the player can
  // actually die in every mode (world/boss/parry used to floor HP at 10).
  // Death opens a settlement modal: killer, treatment fee, a word quiz
  // about the killer (correct = fee halved + word registered), then
  // retry in place or return to town. Fee is charged on choice.
  let deathCtx = null;
  // Cycle 680: death modal ghost-click guard state (see openDeathModal).
  let deathOpenedAt = 0;
  let deathRetryArmed = false;
  let deathTownArmed = false;
  // Cycle 44: pending death settlement persists across refresh —
  // reloading the modal used to erase the fee and restore full HP.
  // Corrupt values fail open (discard + normal start), never lock play.
  const PENDING_DEATH_KEY = 'kotoba_pending_death_v1';
  function savePendingDeath() {
    try {
      if (deathCtx) localStorage.setItem(PENDING_DEATH_KEY, JSON.stringify(deathCtx));
      else localStorage.removeItem(PENDING_DEATH_KEY);
    } catch (e) { /* storage unavailable: in-memory ctx still works */ }
  }
  function loadPendingDeath() {
    try {
      const raw = localStorage.getItem(PENDING_DEATH_KEY);
      if (!raw) return null;
      const v = JSON.parse(raw);
      const modes = ['world', 'boss', 'dungeon', 'outskirts'];
      if (!v || typeof v !== 'object' || !modes.includes(v.mode)
        || typeof v.source !== 'string' || !v.source
        || !Number.isFinite(v.fee) || v.fee < 0) {
        localStorage.removeItem(PENDING_DEATH_KEY);
        return null;
      }
      return {
        mode: v.mode,
        // Cycle 592: keep the village dungeon id across reload, or
        // retry after death in Fushimi/Dotonbori/etc. reopened the
        // Shibuya dungeon at the same floor.
        dungeonId: (typeof v.dungeonId === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(v.dungeonId.trim()))
          ? v.dungeonId.trim() : 'shibuya',
        floor: Math.max(1, Math.min(20, Math.floor(v.floor) || 1)),
        source: v.source.slice(0, 60),
        fee: Math.floor(v.fee),
        quizDone: !!v.quizDone,
        quizCorrect: !!v.quizCorrect
      };
    } catch (e) {
      try { localStorage.removeItem(PENDING_DEATH_KEY); } catch (e2) { /* ignore */ }
      return null;
    }
  }

  // Cycle 60: session restore. Position/zone/vitals lived only in
  // runtime state, so any reload (PWA eviction, SW update, accidental
  // refresh) teleported the player to spawn at full HP and erased a
  // dungeon run's floor. A device-local snapshot (not exported with
  // the save) is written throttled + on hide, and consumed once at
  // START. Death is excluded: pending-death settlement owns that path.
  /*SESSION-CORE-START*/
  const SESSION_KEY = 'kotoba_session_v1';
  const SESSION_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
  const SESSION_ZONES = ['world', 'outskirts', 'dungeon', 'interior'];
  function isSessionZoneId(z) {
    if (SESSION_ZONES.includes(z)) return true;
    return !!(typeof window !== 'undefined' && window.KotobaZones
      && window.KotobaZones.isSessionZone && window.KotobaZones.isSessionZone(z));
  }
  function sessionZoneBound(z) {
    if (typeof window !== 'undefined' && window.KotobaZones && window.KotobaZones.get) {
      const def = window.KotobaZones.get(z);
      if (def && Number.isFinite(def.sessionBound)) return def.sessionBound;
    }
    return (z === 'world' || z === 'outskirts') ? 175 : 40;
  }
  function sanitizeSessionUnlockedZones(raw) {
    if (typeof window !== 'undefined' && window.KotobaZones && window.KotobaZones.sanitizeUnlockedZones) {
      return window.KotobaZones.sanitizeUnlockedZones(raw);
    }
    const defaults = ['world', 'outskirts', 'dungeon', 'interior', 'boss', 'purge'];
    const seen = new Set(defaults);
    const out = defaults.slice();
    if (Array.isArray(raw)) {
      for (const item of raw) {
        if (out.length >= 64) break;
        const z = typeof item === 'string' ? item.trim() : '';
        if (!z || seen.has(z)) continue;
        if (/^[a-z][a-z0-9_-]{0,39}$/.test(z) || /^[a-z]+(:[A-Za-z0-9_-]+)?$/.test(z)) {
          seen.add(z);
          out.push(z);
        }
      }
    }
    return out;
  }
  function sanitizeSessionTownProgress(raw) {
    if (typeof window !== 'undefined' && window.KotobaZones && window.KotobaZones.sanitizeTownProgress) {
      return window.KotobaZones.sanitizeTownProgress(raw);
    }
    const out = {
      shibuya: {
        unlocked: true, visited: true, waypointUnlocked: true,
        questsDone: 0, npcsMet: 0, maxDungeonFloor: 0, bossDefeated: false
      }
    };
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    let count = 1;
    for (const [k, entry] of Object.entries(raw)) {
      const id = typeof k === 'string' ? k.trim() : '';
      if (!/^[a-z][a-z0-9_-]{0,39}$/.test(id)) continue;
      if (id !== 'shibuya' && count >= 32) break;
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const isShibuya = id === 'shibuya';
      const cnt = (n, hi) => {
        const m = Math.floor(Number(n));
        return Number.isFinite(m) && m > 0 ? Math.min(hi, m) : 0;
      };
      out[id] = {
        unlocked: isShibuya ? true : entry.unlocked === true,
        visited: isShibuya ? true : entry.visited === true,
        waypointUnlocked: isShibuya ? true : entry.waypointUnlocked === true,
        questsDone: cnt(entry.questsDone, 10000),
        npcsMet: cnt(entry.npcsMet, 10000),
        maxDungeonFloor: cnt(entry.maxDungeonFloor, 100),
        bossDefeated: entry.bossDefeated === true
      };
      if (!isShibuya) count++;
    }
    return out;
  }
  function sessionZoneForMode(mode, prevMode) {
    if (isSessionZoneId(mode)) return mode;
    if ((mode === 'phone' || mode === 'dialogue') && isSessionZoneId(prevMode)) return prevMode;
    return 'world';
  }
  function sanitizeSession(v, now) {
    if (!v || typeof v !== 'object' || !isSessionZoneId(v.zone)) return null;
    const bound = sessionZoneBound(v.zone);
    if (!Number.isFinite(v.x) || !Number.isFinite(v.z)
      || Math.abs(v.x) > bound || Math.abs(v.z) > bound) return null;
    if (!Number.isFinite(v.hp) || v.hp <= 0) return null;
    if (!Number.isFinite(v.savedAt) || v.savedAt > now + 5 * 60 * 1000
      || now - v.savedAt > SESSION_MAX_AGE_MS) return null;
    const clamp = (n, lo, hi, dflt) => Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt;
    return {
      zone: v.zone,
      x: v.x, z: v.z,
      yaw: clamp(v.yaw, -Math.PI * 2, Math.PI * 2, Math.PI),
      hp: clamp(v.hp, 1, 9999, 100),
      sp: clamp(v.sp, 0, 9999, 100),
      ougi: clamp(v.ougi, 0, 100, 45),
      floor: Math.max(1, Math.min(20, Math.floor(v.floor) || 1)),
      dungeonId: (typeof v.dungeonId === 'string' && /^[a-z][a-z0-9_-]{0,39}$/.test(v.dungeonId.trim()))
        ? v.dungeonId.trim() : 'shibuya',
      shopId: (v.zone === 'interior' && typeof v.shopId === 'string' && v.shopId)
        ? v.shopId.slice(0, 60) : null,
      // Cycle 592: village shop interiors are not in Study.db.shops
      // (Shibuya only), so a reload inside one dropped the player at
      // world spawn and lost the village return point. Persist the
      // minimal shop cfg + return zone/position, sanitized.
      shopCfg: (v.zone === 'interior' && v.shopCfg && typeof v.shopCfg === 'object'
        && typeof v.shopCfg.id === 'string' && /^[a-z][a-z0-9_-]{0,59}$/.test(v.shopCfg.id))
        ? {
            id: v.shopCfg.id,
            nameKo: typeof v.shopCfg.nameKo === 'string' ? v.shopCfg.nameKo.slice(0, 80) : '',
            nameJa: typeof v.shopCfg.nameJa === 'string' ? v.shopCfg.nameJa.slice(0, 80) : '',
            icon: typeof v.shopCfg.icon === 'string' ? v.shopCfg.icon.slice(0, 8) : ''
          } : null,
      shopReturn: (v.zone === 'interior' && v.shopReturn && typeof v.shopReturn === 'object'
        && isSessionZoneId(v.shopReturn.zone) && v.shopReturn.zone !== 'interior'
        && v.shopReturn.zone !== 'dungeon' && v.shopReturn.zone !== 'world'
        && Number.isFinite(v.shopReturn.x) && Number.isFinite(v.shopReturn.z)
        && Math.abs(v.shopReturn.x) <= sessionZoneBound(v.shopReturn.zone)
        && Math.abs(v.shopReturn.z) <= sessionZoneBound(v.shopReturn.zone))
        ? {
            zone: v.shopReturn.zone, x: v.shopReturn.x, z: v.shopReturn.z,
            yaw: clamp(v.shopReturn.yaw, -Math.PI * 2, Math.PI * 2, 0)
          } : null,
      unlockedZones: sanitizeSessionUnlockedZones(v.unlockedZones),
      townProgress: sanitizeSessionTownProgress(v.townProgress),
      savedAt: v.savedAt
    };
  }
  function buildSessionSnapshot(s, now) {
    if (!s || s.mode === 'title' || s.dead || !(s.hp > 0)) return null;
    const zone = sessionZoneForMode(s.mode, s.prevMode);
    // Boss/purge arenas have their own coordinate frames; restore to
    // the world spawn instead of dropping the player at arena coords.
    const arena = zone === 'world' && s.mode !== 'world'
      && s.mode !== 'phone' && s.mode !== 'dialogue';
    const prof = (typeof Study !== 'undefined' && Study && Study.profile) ? Study.profile : null;
    return sanitizeSession({
      zone,
      x: arena ? 0 : s.player.x,
      z: arena ? 6 : s.player.z,
      yaw: s.player.yaw,
      hp: s.hp, sp: s.sp, ougi: s.ougi,
      floor: s.dungeonFloor || 1,
      dungeonId: zone === 'dungeon' ? (s.dungeonId || 'shibuya') : 'shibuya',
      shopId: zone === 'interior' && s.activeShop ? s.activeShop.id : null,
      shopCfg: zone === 'interior' && s.activeShop ? {
        id: s.activeShop.id, nameKo: s.activeShop.nameKo || '',
        nameJa: s.activeShop.nameJa || '', icon: s.activeShop.icon || ''
      } : null,
      shopReturn: zone === 'interior' && s.shopReturn ? s.shopReturn : null,
      unlockedZones: s.unlockedZones || (prof && prof.unlockedZones),
      townProgress: s.townProgress || (prof && prof.townProgress),
      savedAt: now
    }, now);
  }
  /*SESSION-CORE-END*/
  let pendingSessionRestore = null;
  let lastSessionJson = '';
  // Cycle 730: a save import/restore replaces the profile, but the
  // device-local session snapshot (zone/floor/shop/vitals) is not
  // part of the export and survived the reload -- the imported
  // profile woke up in the old session's dungeon floor or village
  // shop, bypassing elevator/town gates the guide promises do not
  // carry over. Invalidate on applied/partial imports and latch
  // the writer off, or the reload's pagehide/interval would
  // resurrect the old snapshot from in-memory state.
  let sessionSnapshotInvalidated = false;
  function invalidateSessionSnapshot() {
    sessionSnapshotInvalidated = true;
    pendingSessionRestore = null;
    lastSessionJson = '';
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
  }
  function saveSessionSnapshot() {
    if (sessionSnapshotInvalidated || deathCtx) return;
    const snap = buildSessionSnapshot(state, Date.now());
    if (!snap) return;
    const json = JSON.stringify(snap);
    // savedAt changes every call; compare without it to avoid writes.
    const body = json.replace(/"savedAt":\d+/, '');
    if (body === lastSessionJson) return;
    lastSessionJson = body;
    try { localStorage.setItem(SESSION_KEY, json); } catch (e) { /* quota: session is best-effort */ }
  }
  function loadSessionSnapshot() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return null;
      const snap = sanitizeSession(JSON.parse(raw), Date.now());
      if (!snap) { localStorage.removeItem(SESSION_KEY); return null; }
      if (snap.zone === 'interior' && !snap.shopId) return null;
      return snap;
    } catch (e) {
      try { localStorage.removeItem(SESSION_KEY); } catch (e2) { /* ignore */ }
      return null;
    }
  }
  // Called inside zone-entry fades after the spawn assignment, so a
  // restored position wins over the zone entrance exactly once.
  function consumeSessionRestore(zone) {
    const snap = pendingSessionRestore;
    if (!snap || snap.zone !== zone) return false;
    pendingSessionRestore = null;
    state.player.x = snap.x;
    state.player.z = snap.z;
    state.player.yaw = snap.yaw;
    petPos.x = snap.x + 1.25;
    petPos.z = snap.z + 0.6;
    return true;
  }
  setInterval(saveSessionSnapshot, 5000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveSessionSnapshot();
  });
  window.addEventListener('pagehide', saveSessionSnapshot);

  /*FAIR-SHUFFLE-CORE-START*/
  // Cycle 248: quiz choices and chant tokens were shuffled with
  // sort(() => Math.random() - 0.5), a comparator that is not a
  // total order, so the result is heavily biased: measured over
  // 200k shuffles of 4 choices, the element starting first (the
  // correct answer in both death quizzes) stayed first 36.2% of
  // the time and landed last 31.0%, vs 25% fair -- guessing the
  // first choice beat chance by half again. Fisher-Yates on a
  // copy gives every permutation equal probability and never
  // mutates the source pool. A garbage rng value is clamped into
  // range instead of producing an out-of-bounds swap.
  function fairShuffle(arr, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const copy = Array.isArray(arr) ? arr.slice() : [];
    for (let i = copy.length - 1; i > 0; i--) {
      let r = Number(rand());
      if (!Number.isFinite(r)) r = 0;
      r = Math.min(0.999999999, Math.max(0, r));
      const j = Math.floor(r * (i + 1));
      const tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
    }
    return copy;
  }
  /*FAIR-SHUFFLE-CORE-END*/
  function deathFeeFor(yen) {
    return Math.min(Math.max(0, yen || 0), Math.min(3000, 300 + Math.round((yen || 0) * 0.05)));
  }
  function buildDeathQuiz(sourceName) {
    const D = window.KotobaRpgData;
    const baseMobs = D && D.MONSTERS ? Object.values(D.MONSTERS) : [];
    const extraMobs = (window.ShibuyaDungeon && window.ShibuyaDungeon.getAllDungeonMonsters)
      ? Object.values(window.ShibuyaDungeon.getAllDungeonMonsters()) : [];
    const mobs = baseMobs.concat(extraMobs);
    const killer = mobs.find((m) => m.nameJa === sourceName);
    if (killer && mobs.length >= 4) {
      const others = fairShuffle(mobs.filter((m) => m.id !== killer.id)).slice(0, 3);
      const choices = fairShuffle([killer, ...others])
        .map((m) => ({ label: m.nameKo, correct: m.id === killer.id }));
      return {
        question: `「${killer.nameJa}」(${killer.reading})는 어떤 요괴일까요? 맞히면 치료비 절반!`,
        choices,
        word: { word: killer.nameJa, reading: killer.reading, meaning: killer.nameKo },
        explain: killer.descKo || ''
      };
    }
    const vocab = (Study && Study.db && Study.db.vocab) || [];
    if (vocab.length >= 4) {
      const due = Study.getDueReviews ? Study.getDueReviews() : [];
      const dueWords = vocab.filter((w) => due.some((d) => d.word === w.word));
      const pool = dueWords.length ? dueWords : vocab;
      const target = pool[Math.floor(Math.random() * pool.length)];
      // Cycle 89: exact-meaning exclusion let synonym glosses
      // (개선 vs 개선하기) in as a second correct answer.
      const othersPool = vocab.filter((w) => w.word !== target.word && w.meaning !== target.meaning
        && !(Study.glossesOverlap && Study.glossesOverlap(target.meaning, w.meaning)));
      const others = fairShuffle(othersPool).slice(0, 3);
      const choices = fairShuffle([target, ...others])
        .map((w) => ({ label: w.meaning, correct: w.word === target.word }));
      return {
        question: `「${target.word}」(${target.reading})의 뜻은? 맞히면 치료비 절반!`,
        choices,
        word: { word: target.word, reading: target.reading, meaning: target.meaning },
        explain: ''
      };
    }
    return null;
  }
  function openDeathModal(sourceName, restored) {
    const mode = restored ? restored.mode : state.mode;
    deathCtx = restored || {
      mode,
      dungeonId: state.dungeonId || 'shibuya',
      floor: state.dungeonFloor || 1,
      source: sourceName || '몬스터',
      fee: Study ? deathFeeFor(Study.profile.yen) : 0,
      quizDone: false,
      quizCorrect: false
    };
    savePendingDeath();
    state.dead = true;
    // Cycle 680: the modal appears mid-combat while the player is
    // still tapping attack/dash, so an in-flight tap could land on
    // a quiz choice (answering it, usually wrong, and losing the
    // fee-halving chance) or on retry/town (settling the fee and
    // leaving before the quiz is even read). Same guard as cycles
    // 677/679: a button only counts when its own fresh pointerdown
    // armed it after the opening window; keyboard clicks (detail 0)
    // pass the time guard alone.
    deathOpenedAt = performance.now();
    deathRetryArmed = false;
    deathTownArmed = false;
    clearCombatQuizState();
    const srcEl = document.getElementById('death-source');
    const feeEl = document.getElementById('death-fee');
    const qEl = document.getElementById('death-quiz-q');
    const choicesEl = document.getElementById('death-choices');
    const resultEl = document.getElementById('death-quiz-result');
    const retryBtn = document.getElementById('btn-death-retry');
    if (srcEl) srcEl.textContent = `${deathCtx.source}에게 쓰러졌다…`;
    if (resultEl) resultEl.textContent = '';
    const renderFee = () => {
      if (!feeEl) return;
      const fee = deathCtx.quizCorrect ? Math.floor(deathCtx.fee / 2) : deathCtx.fee;
      feeEl.innerHTML = `치료비 <strong>¥${fee.toLocaleString()}</strong>${deathCtx.quizCorrect ? ' (퀴즈 정답으로 절반!)' : ''}<br>아이템·경험치·도감은 그대로 유지돼요.`;
    };
    renderFee();
    const quiz = deathCtx.quizDone ? null : buildDeathQuiz(deathCtx.source);
    if (deathCtx.quizDone && resultEl) {
      resultEl.textContent = deathCtx.quizCorrect
        ? '퀴즈 정답으로 치료비가 절반이 됐어요.'
        : '퀴즈는 이미 풀었어요.';
    }
    if (qEl && choicesEl && quiz) {
      qEl.innerHTML = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(quiz.question, Study.profile.pitchAccentOn) : quiz.question;
      choicesEl.innerHTML = '';
      quiz.choices.forEach((ch) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'death-choice';
        b.textContent = ch.label;
        let deathChoiceArmed = false;
        b.addEventListener('pointerdown', () => {
          deathChoiceArmed = choiceClickAllowed(deathOpenedAt, performance.now(), 1, true);
        });
        b.addEventListener('click', (e) => {
          if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathChoiceArmed)) return;
          if (!deathCtx || deathCtx.quizDone) return;
          deathCtx.quizDone = true;
          deathCtx.quizCorrect = !!ch.correct;
          savePendingDeath();
          choicesEl.querySelectorAll('button').forEach((btn, i) => {
            btn.disabled = true;
            if (quiz.choices[i].correct) btn.classList.add('correct');
            else if (btn === b) btn.classList.add('wrong');
          });
          // Cycle 32: death-quiz answer is a recall signal too
          // (missed word registers + activates for today's review).
          if (Study && Study.recordQuizOutcome) {
            try { Study.recordQuizOutcome([quiz.word], !!ch.correct, 'death'); } catch (e) { /* word shape guard */ }
          } else if (Study && Study.registerWord) {
            try { Study.registerWord(quiz.word); } catch (e) { /* word shape guard */ }
          }
          if (resultEl) {
            resultEl.innerHTML = Study && Study.annotateKanjiHtml
              ? Study.annotateKanjiHtml(ch.correct
                ? `정답! 「${quiz.word.word}」(${quiz.word.reading}) = ${quiz.word.meaning}${quiz.explain ? ` — ${quiz.explain}` : ''} 도감에 등록했어요.`
                : `아쉬워요. 「${quiz.word.word}」(${quiz.word.reading}) = ${quiz.word.meaning}${quiz.explain ? ` — ${quiz.explain}` : ''} 도감에 등록했으니 다음엔 맞혀봐요.`,
                Study.profile.pitchAccentOn)
              : (ch.correct ? '정답!' : '아쉬워요.');
          }
          if (ch.correct) Sound.reward(); else Sound.hit();
          renderFee();
        });
        choicesEl.appendChild(b);
      });
    } else {
      if (qEl) qEl.textContent = '';
      if (choicesEl) choicesEl.innerHTML = '';
    }
    if (retryBtn) {
      retryBtn.textContent = mode === 'dungeon' ? `${deathCtx.floor}층 입구에서 재도전`
        : mode === 'boss' ? '보스전 재도전'
        : mode === 'outskirts' ? '요요기에서 재도전' : '그 자리에서 일어나기';
      retryBtn.classList.toggle('hidden', false);
    }
    if (deathModal) deathModal.classList.remove('hidden');
    haptic([60, 40, 60]);
  }
  function resolveDeath(retry) {
    if (!deathCtx) return;
    const ctx = deathCtx;
    deathCtx = null;
    state.dead = false;
    if (deathModal) deathModal.classList.add('hidden');
    let fee = ctx.quizCorrect ? Math.floor(ctx.fee / 2) : ctx.fee;
    if (Study && fee > 0) {
      fee = Math.min(fee, Study.profile.yen);
      Study.profile.yen -= fee;
      Study.saveProfile();
      state.yen = Study.profile.yen;
    }
    savePendingDeath(); // deathCtx already null: clears the stored settlement
    state.hp = state.maxHp;
    state.sp = state.maxSp;
    state.player.invuln = 1.2;
    state.combo = 0;
    if (retry && ctx.mode === 'dungeon') {
      enterDungeon(ctx.floor, { dungeonId: ctx.dungeonId || 'shibuya' });
      showToast(`치료비 ¥${fee.toLocaleString()} — ${ctx.floor}층 입구에서 다시 도전!`);
    } else if (retry && ctx.mode === 'boss') {
      enterBossMode();
      showToast(`치료비 ¥${fee.toLocaleString()} — 보스전 재도전!`);
    } else if (retry && ctx.mode === 'outskirts') {
      enterOutskirts();
      showToast(`치료비 ¥${fee.toLocaleString()} — 요요기에서 다시 도전!`);
    } else if (retry && ctx.mode === 'world') {
      showToast(`치료비 ¥${fee.toLocaleString()} — 다시 일어섰다!`);
    } else {
      returnToWorld();
      showToast(`도겐자카 클리닉에서 치료받았다. (치료비 ¥${fee.toLocaleString()}, 아이템·경험치 유지)`);
    }
    updateHudBars();
  }
  function applyRpgDamage(amount, sourceName) {
    if (state.dead || state.player.invuln > 0) return;
    const assist = combatAssistProfile(controlsSettings.combatAssist);
    const dmg = assistedDamage(amount || 8, controlsSettings.combatAssist);
    state.hp = Math.max(0, state.hp - dmg);
    state.player.invuln = assist.invuln;
    state.shake = 0.25;
    Sound.hit();
    spawnFloatingText(new THREE.Vector3(state.player.x, 2.2, state.player.z), `-${dmg}`, 'player-hit');
    updateHudBars();
    if (state.hp <= 0) openDeathModal(sourceName);
  }

  // Shared onHit feedback for dungeon/outskirts slashes (A-3 juice stack).
  function makeSlashOnHit(el, step, finisher) {
    let soundPlayed = false;
    return (hx, hz, dmg, kind, label) => {
      state.combo += 1; state.comboTimer = 4.0;
      state.ougi = Math.min(100, state.ougi + (kind === 'break' ? 10 : kind === 'weak' ? 7 : 4));
      spawnHitParticles(hx, 1.1, hz, el.color, finisher ? 16 : kind === 'break' ? 14 : 9, finisher ? 5.6 : 4.2);
      if (!soundPlayed && Sound.hitImpact) Sound.hitImpact(step, finisher || kind === 'break');
      if (kind === 'break') {
        if (!soundPlayed) Sound.kanjiBreak();
        state.shake = Math.max(state.shake, 0.24);
        state.hitstop = Math.max(state.hitstop, 0.05); haptic(28);
        spawnShockRing(new THREE.Vector3(hx, 1.0, hz), el.color, 4.5);
      } else if (kind === 'weak' || kind === 'crit' || finisher) {
        state.hitstop = Math.max(state.hitstop, 0.03); haptic(12);
      }
      soundPlayed = true;
      spawnFloatingText(new THREE.Vector3(hx, 2.0, hz), label, kind);
    };
  }

  // Cycle 67: one dungeon kill/boss-defeat funnel for every killing
  // blow (slash / ougi / pet). The pet path used to pay a second
  // boss reward on top of onKill (no farmMult), and the floor-10
  // kagura_silver weapon only dropped on a slash killing blow, so
  // ougi/pet finishes silently missed it. Rewards live in onKill
  // (xp already farmMult-scaled by the dungeon system); the boss
  // funnel is presentation + the floor weapon/share, paid once.
  function handleDungeonKill(def, yenDrop, farmMult, prefix) {
    if (def.isGolden && Sound.golden) Sound.golden();
    if (def.isGolden) spawnCelebrationVfx('boss'); // cycle 429: boss funnel owns boss VFX
    if (!Study) return;
    // Cycle 620: farmMult 0 (exhausted floor) must pay nothing --
    // (farmMult || 1) turned 0 back into full XP.
    const xpGain = farmMult === 0 ? 0
      : Math.max(1, Math.round(def.xp * (farmMult == null ? 1 : farmMult)));
    const r = Study.awardReward({ xp: xpGain, stamps: 0, yen: 0,
      purified: farmMult === 0 ? 0 : 1 });
    // Cycle 330: regular dungeon mob kills use the coalesced ordinary
    // combat toast channel instead of high-priority FIFO queuing;
    // rare golden kills keep high-priority celebration treatment.
    const toastOpts = def.isGolden
      ? undefined
      : { priority: 'normal', combat: true, kind: 'kill', label: `${def.nameJa}(${def.nameKo})`, xp: xpGain, yen: 0 };
    handleStudyReward(r, def.isGolden
      ? `${def.nameKo} 격파! (+${xpGain} XP, ¥${yenDrop} 대량 드롭!)`
      : farmMult === 0
        ? `${prefix || ''}${def.nameJa}(${def.nameKo}) 격파! (오늘 이 층 보상은 다 받았어요)`
        : `${prefix || ''}${def.nameJa}(${def.nameKo}) 격파! (+${xpGain} XP)`, toastOpts);
  }
  // Cycle 360 (G9): room-clear bonus, once per room per floor per day.
  function handleDungeonRoomClear(roomId, mobCount) {
    const floor = window.ShibuyaDungeon ? window.ShibuyaDungeon.getFloor() : 1;
    const dId = state.dungeonId || 'shibuya';
    const claimed = !window.KotobaRpg || !window.KotobaRpg.claimRoomClear
      || window.KotobaRpg.claimRoomClear(floor, dId, roomId);
    if (!claimed) return;
    // Cycle 622: room-clear yen/XP ignored the floor farmMult, so
    // an exhausted floor still paid in full (chest yen decayed).
    const farmMult = window.ShibuyaDungeon && window.ShibuyaDungeon.getFarmMult
      ? window.ShibuyaDungeon.getFarmMult() : 1;
    const rew = window.KotobaRpg && window.KotobaRpg.roomClearReward
      ? window.KotobaRpg.roomClearReward(floor, mobCount, farmMult)
      : { yen: Math.round(145 * mobCount * farmMult), xp: Math.round(4 * mobCount * farmMult) };
    if (Study) Study.awardReward({ xp: rew.xp, yen: rew.yen });
    spawnRoomClearVfx(mobCount, floor);
    showToast(farmMult === 0
      ? '방 정리 완료! (오늘 이 층 보상은 다 받았어요)'
      : `방 정리 완료! +¥${rew.yen.toLocaleString()} · +${rew.xp} XP`);
    updateHudBars();
  }
  function handleDungeonBossDefeated(def, floor) {
    bossHud.classList.add('hidden');
    const dId = state.dungeonId || 'shibuya';
    if (window.KotobaRpg && window.KotobaRpg.recordDungeonBossDefeated) {
      window.KotobaRpg.recordDungeonBossDefeated(dId);
    }
    // Cycle 350 (G9): first boss clear of the day pays full; repeat
    // kills decay (yen/XP x farm mult, no stamps/items).
    // Cycle 618: decayed repeats are capped per day; past the cap the
    // branches below pay x0 and the toast says rewards are claimed.
    const bossClaim = (window.KotobaRpg && window.KotobaRpg.claimBossReward)
      ? window.KotobaRpg.claimBossReward(dId, floor)
      : { firstToday: true, mult: 1, stamps: true, items: true };
    const bossRewardNote = bossClaim.tier === 'none'
      ? ' (오늘 던전 보스 보상은 다 받았어요)' : '';
    spawnBossDefeatVfx(bossDefeatVfxPlan({
      defeated: true, dungeonId: dId, floor, firstToday: bossClaim.firstToday
    }));
    if (dId === 'fushimi' && floor === 15) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('fushimi') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 180) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 4500) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 5) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`15층 수호신 ${def.nameJa}(이나리 대여우신) 격파! 후시미 지하 회랑 완전 제패!${bossRewardNote}`);
    } else if (dId === 'dotonbori' && floor === 15) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('dotonbori') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 190) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 4800) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 5) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`15층 수호자 ${def.nameJa}(대문어 대왕) 격파! 도톤보리 지하 상가 완전 제패!${bossRewardNote}`);
    } else if (dId === 'okinawa' && floor === 12) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('okinawa') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 200) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 5000) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 5) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`12층 수호신 ${def.nameJa}(류구 산호룡) 격파! 산호 동굴 완전 제패!${bossRewardNote}`);
    } else if (dId === 'sapporo' && floor === 15) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('sapporo') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 230) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 5500) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 6) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`15층 수호신 ${def.nameJa}(설신 여제) 격파! 빙설 지하 회랑 완전 제패!${bossRewardNote}`);
    } else if (dId === 'sumida' && floor === 10) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('sumida') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 150) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 4000) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 4) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`10층 수호신 ${def.nameJa}(갓파왕) 격파! 스미다강 지하 수로 완전 제패!${bossRewardNote}`);
    } else if (dId === 'meiji' && floor === 10) {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('meiji') : null;
      const rew = (dDef && dDef.rewards) || {};
      if (Study) {
        Study.awardReward({
          xp: Math.round((rew.bossRewardXp || 155) * bossClaim.mult),
          yen: Math.round((rew.bossRewardYen || 4100) * bossClaim.mult),
          stamps: bossClaim.stamps ? (rew.bossRewardStamps || 4) : 0
        });
      }
      if (window.KotobaRpg && rew.bossRewardItems && bossClaim.items) {
        for (const [itemId, qty] of Object.entries(rew.bossRewardItems)) {
          window.KotobaRpg.addItem(itemId, qty);
        }
      }
      showToast(`10층 수호신 ${def.nameJa}(대텐구왕) 격파! 메이지 숲 지하전 완전 제패!${bossRewardNote}`);
    } else if (dId === 'shibuya' && floor === 10 && window.KotobaRpg) {
      const gotNew = window.KotobaRpg.grantWeaponDirectly('kagura_silver');
      showToast(`10층 수호자 ${def.nameJa} 격파!${gotNew ? ' [銀の神楽刀(은빛 카구라 도)] 획득!' : ''}`);
    } else if (dId === 'shibuya' && floor === 20) {
      showToast('20층 언령대마왕 격파! 시부야 지하 미궁 완전 제패!');
    } else {
      showToast(`${floor}층 보스 ${def.nameJa} 격파! 보물상자를 열어보세요!${bossRewardNote}`);
    }
    queueDefeatShare(defeatPhotoMeta(def.nameJa, def.nameKo, floor));
  }

  function performSlash(fromBuffer) {
    if (state.mode === 'purge') { firePurgeBolt(); return; }
    // Cycle 578 (UI audit P1-2): villages/roads/interiors expose the
    // same 斬 button but silently swallowed it. Swing motion+sound
    // play everywhere the player can move; hit resolution below
    // still only runs in combat modes.
    if (!isMoveActionMode()) return;
    if (state.player.slashTimer > 0) {
      // 100ms input buffer: a press just before recovery still counts.
      if (!fromBuffer) state.inputBuffer.attack = 0.1;
      return;
    }
    if (state.player.slashComboWindow <= 0) state.player.slashCombo = 0;
    const step = state.player.slashCombo;
    const finisher = step === 2;
    state.player.slashCombo = (step + 1) % 3;
    state.player.slashComboWindow = 1.15;
    // Re-attack interval 0.32s (was ~0.12s); finisher has longer recovery.
    state.player.slashAnimDur = finisher ? 0.46 : 0.32;
    state.player.slashTimer = state.player.slashAnimDur;
    const dmgMult = finisher ? 1.45 : 1.0;

    const el = autoSelectElement();
    hero.slashArcMat.color.setHex(el.color);
    hero.slashArcMat.opacity = 0.88;
    hero.slashArc.rotation.z = [-0.3, 0.3, 0][step];
    hero.slashArc.scale.setScalar(finisher ? 1.4 : 1.0);
    Sound.slash(step);

    if (state.mode === 'outskirts' && window.ShibuyaOutskirts) {
      const st = window.KotobaRpg ? window.KotobaRpg.getComputedStats() : { atk: 20, critChance: 0.1 };
      const fwd = { x: Math.sin(state.player.yaw), z: Math.cos(state.player.yaw) };
      const res = window.ShibuyaOutskirts.playerAttack(
        outskirtsGroup,
        { x: state.player.x, z: state.player.z },
        fwd, finisher ? 5.5 : 4.4, (st.slashBase || st.atk + 6) * dmgMult, el.id, st.critChance,
        {
          onHit: makeSlashOnHit(el, step, finisher),
          onKill: (def, yenDrop, farmMult) => {
            if (Study) {
              const xpGain = farmMult === 0 ? 0 : Math.max(1, Math.round(def.xp * (farmMult == null ? 1 : farmMult))); const r = Study.awardReward({ xp: xpGain, stamps: 0, yen: 0, purified: farmMult === 0 ? 0 : 1 });
              handleStudyReward(r, `${def.nameJa}(${def.nameKo}) 처치! (+${xpGain} XP, ¥${yenDrop} 드롭)`, {
                priority: 'normal', combat: true, kind: 'kill',
                label: `${def.nameJa}(${def.nameKo})`, xp: xpGain, yen: yenDrop
              });
            }
          }
        },
        { finisher, knockMult: finisher ? 2.0 : 1.0 }
      );
      if (res.hitCount === 0) {
        const safe = window.ShibuyaOutskirts.resolveCollision(state.player.x + fwd.x * 0.35, state.player.z + fwd.z * 0.35);
        state.player.x = safe.x; state.player.z = safe.z;
      }
      updateHudBars();
      return;
    }

    if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
      const st = window.KotobaRpg ? window.KotobaRpg.getComputedStats() : { atk: 20, critChance: 0.1 };
      const fwd = { x: Math.sin(state.player.yaw), z: Math.cos(state.player.yaw) };
      const res = window.ShibuyaDungeon.playerAttack(
        { x: state.player.x, z: state.player.z },
        fwd, finisher ? 5.6 : 4.5, (st.slashBase || st.atk + 6) * dmgMult, el.id, st.critChance,
        {
          onHit: makeSlashOnHit(el, step, finisher),
          onKill: (def, yenDrop, farmMult) => handleDungeonKill(def, yenDrop, farmMult),
          onLadderFound: handleLadderFound,
          onBossDefeated: handleDungeonBossDefeated,
          onRoomClear: handleDungeonRoomClear
        },
        { finisher, knockMult: finisher ? 2.0 : 1.0 }
      );
      if (res.hitCount === 0) {
        const safe = window.ShibuyaDungeon.resolveCollision(state.player.x + fwd.x * 0.35, state.player.z + fwd.z * 0.35);
        state.player.x = safe.x; state.player.z = safe.z;
      }
      updateHudBars();
      return;
    }

    if (state.mode === 'world') {
      const stats = combatStats();
      let hitAny = false;
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        const dx = e.x - state.player.x, dz = e.z - state.player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 4.8 && slashFacingOk(dx, dz, dist)) {
          hitAny = true;
          const isBreak = el.id === e.weak;
          const isCrit = Math.random() < (stats.critChance || 0.08);
          const dmg = slashDamage(stats, isBreak, isCrit, dmgMult, 1.0);
          e.hp -= dmg;
          state.combo += 1;
          state.comboTimer = 4.0;
          state.ougi = Math.min(100, state.ougi + (isBreak ? 14 : 6));

          const ePos = new THREE.Vector3(e.x, 2.3, e.z);
          spawnHitParticles(e.x, 1.4, e.z, el.color, finisher ? 16 : 10, 4.6);
          if (Sound.hitImpact) Sound.hitImpact(step, finisher);
          if (isBreak) {
            Sound.kanjiBreak();
            state.hitstop = 0.05;
            state.shake = 0.28;
            spawnShockRing(ePos, el.color, 5.2);
            spawnFloatingText(ePos, `漢字BREAK! ${el.kanji} -${dmg}`, 'break');
          } else {
            spawnFloatingText(ePos, isCrit ? `CRIT -${dmg}` : `-${dmg}`, isCrit ? 'crit' : 'normal');
          }
          if (e.hp <= 0) {
            if (e.model.group.parent) e.model.group.parent.remove(e.model.group);
            state.enemies.splice(i, 1);
            spawnShockRing(ePos, 0xe9b44c, 6.2);
            handleWorldEnemyDefeated(e);
          }
        }
      }
      if (!hitAny) {
        const res = resolveWorldCollision(
          state.player.x + Math.sin(state.player.yaw) * 0.4,
          state.player.z + Math.cos(state.player.yaw) * 0.4
        );
        state.player.x = res.x;
        state.player.z = res.z;
      }
    } else if (state.mode === 'boss' && state.boss.hp > 0) {
      const stats = combatStats();
      const dx = state.boss.x - state.player.x, dz = state.boss.z - state.player.z;
      const dist = Math.hypot(dx, dz);
      if (dist < (finisher ? 8.0 : 7.2) && slashFacingOk(dx, dz, dist)) {
        const bossWeak = Data.elements[state.boss.weakIdx];
        const isBreak = el.id === bossWeak.id;
        const isCrit = Math.random() < (stats.critChance || 0.08);
        const mult = state.boss.staggeredTimer > 0 ? 1.8 : 1.0;
        const dmg = slashDamage(stats, isBreak, isCrit, dmgMult, mult);
        state.boss.hp = Math.max(0, state.boss.hp - dmg);
        state.boss.stagger = Math.min(100, state.boss.stagger + (isBreak ? 16 : 6));
        state.combo += 1;
        state.comboTimer = 4.0;
        state.ougi = Math.min(100, state.ougi + (isBreak ? 10 : 5));

        const bPos = new THREE.Vector3(state.boss.x, 4.4, state.boss.z);
        spawnHitParticles(state.boss.x, 3.2, state.boss.z, el.color, finisher ? 18 : 11, 5.0);
        if (Sound.hitImpact) Sound.hitImpact(step, finisher);
        if (isBreak) {
          Sound.kanjiBreak();
          state.shake = 0.25;
          spawnShockRing(bPos, el.color, 6.5);
          spawnFloatingText(bPos, `WEAK BREAK! -${dmg}`, 'break');
        } else {
          spawnFloatingText(bPos, isCrit ? `CRIT -${dmg}` : `-${dmg}`, 'crit');
        }
        checkBossStagger();
        updateBossHud();
        if (state.boss.hp <= 0) handleBossVictory();
      }
    }
    updateHudBars();
  }

  // Cycle 678: attack/dash have a 100ms input buffer but jump had
  // none, so pressing jump a beat before landing was swallowed and
  // the hop (with its 0.24s i-frames) never happened. Buffer an
  // airborne press briefly and fire it on landing; a press that
  // outlives the window, or lands after death / a mode change,
  // drops instead of firing stale.
  /*JUMP-BUFFER-CORE-START*/
  const JUMP_BUFFER_SEC = 0.12;
  function jumpBufferDecision(bufferLeft, grounded, y, dead, moveMode) {
    if (!(Number(bufferLeft) > 0)) return 'none';
    if (dead || !moveMode) return 'drop';
    return (grounded || !(Number(y) > 0.14)) ? 'fire' : 'wait';
  }
  /*JUMP-BUFFER-CORE-END*/
  function performJump(fromBuffer) {
    if (!isMoveActionMode()) return;
    if (state.dead) return;
    if (state.player.seated) standUpFromSeat();
    if (!state.player.grounded && state.player.y > 0.14) {
      if (!fromBuffer) state.inputBuffer.jump = JUMP_BUFFER_SEC;
      return;
    }
    state.inputBuffer.jump = 0;
    state.player.vy = 9.4;
    state.player.grounded = false;
    state.player.invuln = Math.max(state.player.invuln, 0.24);
    if (petPos.y <= 0.05) petPos.vy = 6.2;
    Sound.dash();
    spawnShockRing(new THREE.Vector3(state.player.x, 0.18, state.player.z), 0x7df9ff, 2.2);
  }

  // Dash (A-2): revives the dead dashTimer branch. i-frames 0.25s,
  // cooldown 0.9s, costs 20 SP (reviving the dead SP resource).
  const DASH_SP_COST = 20;
  function performDash(fromBuffer) {
    if (!isMoveActionMode()) return;
    if (state.player.dashCd > 0 || state.sp < DASH_SP_COST) {
      if (!fromBuffer) state.inputBuffer.dash = 0.1;
      return;
    }
    if (state.player.seated) standUpFromSeat();
    // Direction: current move input if any, else facing.
    let ix = state.joy.x + state.pad.x, iy = state.joy.y + state.pad.y;
    if (state.keys.KeyA || state.keys.ArrowLeft) ix -= 1;
    if (state.keys.KeyD || state.keys.ArrowRight) ix += 1;
    if (state.keys.KeyW || state.keys.ArrowUp) iy -= 1;
    if (state.keys.KeyS || state.keys.ArrowDown) iy += 1;
    if (Math.hypot(ix, iy) > 0.08) {
      const camYaw = state.mode === 'interior' ? state.interiorCam.yaw : state.cam.yaw;
      const sinY = Math.sin(camYaw), cosY = Math.cos(camYaw);
      let mx = ix * cosY + iy * sinY;
      let mz = -ix * sinY + iy * cosY;
      const n = Math.hypot(mx, mz) || 1;
      state.player.dashDirX = mx / n;
      state.player.dashDirZ = mz / n;
      state.player.yaw = Math.atan2(state.player.dashDirX, state.player.dashDirZ);
    } else {
      state.player.dashDirX = Math.sin(state.player.yaw);
      state.player.dashDirZ = Math.cos(state.player.yaw);
    }
    state.sp -= DASH_SP_COST;
    state.player.dashTimer = 0.22;
    state.player.dashCd = 0.9;
    state.player.invuln = Math.max(state.player.invuln, 0.25);
    state.cam.targetFov = motionFovTarget(54, 60, isMotionReduced());
    Sound.dash();
    haptic(10);
    spawnShockRing(new THREE.Vector3(state.player.x, 0.2, state.player.z), 0xa78bfa, 2.6);
    spawnHitParticles(state.player.x, 0.8, state.player.z, 0xa78bfa, 10, 2.6);
    updateHudBars();
  }

  let ougiTargetTokens = [];
  let ougiPicked = [];
  let ougiWrongCount = 0; // cycle 661: elimination completions decay
  let ougiOpenedAt = 0; // cycle 679: chip ghost-click guard
  let ougiChipOrder = []; // cycle 726: shuffled once per open, stable across picks
  let ougiLastWrongKey = ''; let ougiLastWrongAt = 0; // cycle 726
  let ougiTabMode = 'chips';

  function unleashOugiAttack(damageScale, bannerText, ttsStr, audioUrl, opts) {
    // Cycle 67: a chant/modal completed after death must not pay
    // the reward or damage anything from beyond the grave.
    if (state.dead) { ougiModal.classList.add('hidden'); return; }
    // Cycle 598: no hit branch exists outside combat modes, so a
    // modal submitted after a mode change must not consume the
    // gauge or claim the chant-reward slot either.
    if (!isOugiCombatMode(state.mode)) { ougiModal.classList.add('hidden'); return; }
    const withReward = !opts || opts.reward !== false;
    ougiModal.classList.add('hidden');
    state.ougi = 0;
    Sound.kanjiBreak();
    Sound.playVoice(audioUrl || null, ttsStr, null, 0);
    state.shake = 0.48;
    spawnShockRing(new THREE.Vector3(state.player.x, 0.5, state.player.z), 0xe9b44c, 14.0);
    spawnOugiVfx();
    spawnCelebrationVfx('ice'); // cycle 374: ice pillar alongside flame bolt
    const stats = combatStats();
    const slashBase = stats.slashBase || stats.atk + 6;
    const dmgWorld = Math.round((90 + slashBase * 0.9) * damageScale);
    const dmgBoss = Math.round((105 + slashBase * 0.75) * damageScale);
    if (Study && withReward) {
      // Cycle 661: chip-modal elimination (wrong picks never
      // disabled) pays only the decayed tier, full slot preserved.
      const chantPlan = Study.claimChantReward
        ? Study.claimChantReward(
          { xp: Math.round(15 * damageScale), stamps: 1, yen: 600, purified: 4 },
          opts && opts.wrongCount)
        : { tier: 'full', reward: { xp: Math.round(15 * damageScale), stamps: 1, yen: 600, purified: 4 } };
      const r = Study.awardReward(chantPlan.reward);
      handleStudyReward(r, chantPlan.eliminated && chantPlan.tier !== 'full'
        ? `${bannerText} (오답 뒤 완성이라 감쇠 보상 XP 5예요. 전액 보상은 무오답 완성만 받아요.)`
        : bannerText);
    } else {
      showToast(bannerText);
    }
    if (state.mode === 'world') {
      for (let i = state.enemies.length - 1; i >= 0; i--) {
        const e = state.enemies[i];
        // Cycle 589: ougi is a 12m shockwave, not zone-wide.
        if (Math.hypot(e.x - state.player.x, e.z - state.player.z) > 12) continue;
        e.hp -= dmgWorld;
        spawnFloatingText(new THREE.Vector3(e.x, 2.5, e.z), `奥義 -${dmgWorld}`, 'break');
        if (e.hp <= 0) {
          if (e.model.group.parent) e.model.group.parent.remove(e.model.group);
          state.enemies.splice(i, 1);
          handleWorldEnemyDefeated(e);
        }
      }
    } else if (state.mode === 'boss') {
      state.boss.hp = Math.max(0, state.boss.hp - dmgBoss);
      state.boss.stagger = Math.min(100, state.boss.stagger + Math.round(40 * damageScale));
      spawnFloatingText(new THREE.Vector3(state.boss.x, 4.5, state.boss.z), `文章奥義 -${dmgBoss}!`, 'break');
      // Cycle 67: ougi killing blow never ran the victory check, so
      // an HP-0 boss neither attacked nor died. Same funnel as
      // slash/pet/parry now.
      checkBossStagger();
      updateBossHud();
      if (state.boss.hp <= 0) handleBossVictory();
    } else if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
      window.ShibuyaDungeon.applyOugiAoe(damageScale, {
        onHit: (hx, hz, dmg, kind, label) => spawnFloatingText(new THREE.Vector3(hx, 2.2, hz), label, kind),
        onKill: (def, yenDrop, farmMult) => handleDungeonKill(def, yenDrop, farmMult),
        onLadderFound: handleLadderFound,
        onBossDefeated: handleDungeonBossDefeated,
        onRoomClear: handleDungeonRoomClear
      }, { x: state.player.x, z: state.player.z });
    } else if (state.mode === 'outskirts' && window.ShibuyaOutskirts) {
      window.ShibuyaOutskirts.playerAttack(outskirtsGroup, { x: state.player.x, z: state.player.z }, { x: 0, z: 1 }, 12.0, dmgWorld, autoSelectElement().id, 1.0, {
        onHit: (hx, hz, dmg, kind, label) => spawnFloatingText(new THREE.Vector3(hx, 2.2, hz), `奥義 ${dmg}`, 'break'),
        onKill: (def, yenDrop, farmMult) => { if (Study) Study.awardReward({ xp: farmMult === 0 ? 0 : Math.max(1, Math.round(def.xp * (farmMult == null ? 1 : farmMult))), yen: 0 }); }
      }, { aoe: true });
    }
    updateHudBars();
  }


  // --- OUGI CHANT (cycle5: fire first, quiz = bonus hit, no modal) ---
  const chantStrip = document.getElementById('chant-strip');
  const chantMeaning = document.getElementById('chant-meaning');
  const chantSlots = document.getElementById('chant-slots');
  const chantChoices = document.getElementById('chant-choices');
  const chantTimerEl = document.getElementById('chant-timer');
  const chantBarFill = document.getElementById('chant-bar-fill');
  const chant = { active: false, tokens: [], picked: 0, wrongCount: 0, tts: '', timeLeft: 0, maxTime: 12.0, order: [], lastWrongKey: '', lastWrongAt: 0 }; // cycle 726: wrong-chip repeat guard
  state.chantActive = false;

  // Cycle 15 ougi recall: chant tokens are sentence pieces, not vocab
  // entries, so only tokens that exactly match a collected deck word
  // count as recall (due -> rating 3). Timeout is not a lapse: the
  // sentence was never fully recalled, but no single word was missed.
  function applyOugiRecall(tokens) {
    if (!Study || !Study.submitCombatRecall || !Study.profile) return;
    const seen = new Set();
    (tokens || []).forEach((tk) => {
      // Cycle 65: tokens only know the headword; signal whichever
      // variant card exists (due first) under its identity key.
      const card = Study.anyCardForWord ? Study.anyCardForWord(tk) : Study.profile.fsrsDeck[tk];
      if (!card) return;
      const cardKey = Study.cardKeyOf ? Study.cardKeyOf(card) : tk;
      if (seen.has(cardKey)) return;
      seen.add(cardKey);
      Study.submitCombatRecall(cardKey, true, 'chant', { exposure: 'assisted' });
    });
  }
  function endChant(completed) {
    chant.active = false; state.chantActive = false;
    if (chantStrip) chantStrip.classList.add('hidden');
    // Cycle 67: completing the chant after death pays nothing.
    // Cycle 598: same outside combat modes (no second hit lands).
    if (completed && !state.dead && isOugiCombatMode(state.mode)) {
      applyOugiRecall(chant.tokens);
      unleashOugiAttack(0.8, `詠唱完成! 「${chant.tokens.join(' ')}」 추가타!`, chant.tts, null, { reward: false });
      if (Study) { const chantPlan = Study.claimChantReward ? Study.claimChantReward({ xp: 10, stamps: 1, yen: 320, purified: 2 }, chant.wrongCount) : { tier: 'full', reward: { xp: 10, stamps: 1, yen: 320, purified: 2 } }; const r = Study.awardReward(chantPlan.reward); handleStudyReward(r, chantPlan.tier === 'full' ? '영창 완성 보너스! (+10 XP)' : chantPlan.tier === 'none' ? '영창 완성! (오늘 영창 보상은 다 받았어요)' : chantPlan.eliminated ? '영창 완성! (오답 뒤 완성이라 감쇠 보상 XP 5예요. 전액 보상은 무오답 완성만 받아요.)' : '영창 완성! (오늘 전액 보상은 이미 받았어요. +5 XP)'); }
    }
  }
  // Cycle 67: combat-quiz state must not survive a mode boundary.
  // Leaving mid-parry (exit button / phone travel) only hid the DOM,
  // so parryActive stayed true and the whole game ran at 0.30x
  // slow-motion forever; a live chant likewise carried across modes
  // and could complete (and pay) in the wrong one. Every enter*/
  // returnToWorld/death path runs this. It also invalidates a
  // pending boss-victory return timer (bossReturnRunId below), so
  // leaving or dying inside the 2.4s window cancels the yank home.
  let bossReturnRunId = 0;
  function clearCombatQuizState() {
    bossReturnRunId++;
    state.boss.parryActive = false;
    state.boss.parryData = null;
    state.boss.explainDwell = 0;
    if (parryModal) parryModal.classList.add('hidden');
    endChant(false);
    if (ougiModal) ougiModal.classList.add('hidden');
  }
  function renderChant() {
    chantSlots.innerHTML = '';
    chant.tokens.forEach((tk, i) => {
      const sp = document.createElement('span');
      sp.className = 'chant-slot' + (i < chant.picked ? ' filled' : i === chant.picked ? ' next' : '');
      sp.textContent = i < chant.picked ? tk : '?';
      chantSlots.appendChild(sp);
    });
    chantChoices.innerHTML = '';
    chant.order.forEach((tk, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button'; btn.className = 'chant-chip'; btn.textContent = tk;
      btn.disabled = chant.tokens.slice(0, chant.picked).includes(tk) && tk !== chant.tokens[chant.picked];
      btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); pickChantChip(tk, btn); });
      chantChoices.appendChild(btn);
    });
  }
  function pickChantChip(tk, btn) {
    if (!chant.active) return;
    if (tk === chant.tokens[chant.picked]) {
      chant.picked++;
      Sound.ui(); haptic(8);
      spawnShockRing(new THREE.Vector3(state.player.x, 0.6, state.player.z), 0xe9b44c, 3.5 + chant.picked);
      spawnFloatingText(new THREE.Vector3(state.player.x, 2.6, state.player.z), tk, 'break');
      if (chant.picked >= chant.tokens.length) { endChant(true); return; }
      renderChant();
    } else {
      // Cycle 726: one double-tap on a wrong chip is one mistake.
      const wrongKey = chant.picked + ':' + tk;
      const nowMs = performance.now();
      if (chipPickRepeatDecision(chant.lastWrongKey, chant.lastWrongAt, wrongKey, nowMs) === 'count') {
        chant.lastWrongKey = wrongKey; chant.lastWrongAt = nowMs;
        chant.wrongCount++; // cycle 661
        chant.timeLeft = Math.max(0.1, chant.timeLeft - combatAssistProfile(controlsSettings.combatAssist).chantPenalty);
      }
      Sound.hit();
      if (btn) { btn.classList.add('wrong'); setTimeout(() => btn.classList.remove('wrong'), 300); }
    }
  }
  /*OUGI-BAG-START*/
  // Cycle 179: shuffle-bag draw for ougi sentences. Drawing with
  // replacement from a small pool repeated the same sentence
  // back-to-back (~10% at pool 10) and starved the rest. The bag
  // cycles every sentence once before reshuffling, and a reshuffle
  // never leads with the sentence just drawn. Shared by the chant
  // strip and the long-press modal so both advance the same bag.
  function createOugiBag(pool, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    let bag = [];
    let last = null;
    function refill() {
      bag = pool.slice();
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const tmp = bag[i]; bag[i] = bag[j]; bag[j] = tmp;
      }
      if (bag.length > 1 && last !== null && bag[bag.length - 1] === last) {
        const tmp = bag[bag.length - 1];
        bag[bag.length - 1] = bag[0]; bag[0] = tmp;
      }
    }
    return {
      next() {
        if (!pool.length) return null;
        if (!bag.length) refill();
        last = bag.pop();
        return last;
      },
      remaining() { return bag.length; }
    };
  }
  /*OUGI-BAG-END*/
  const ougiBag = createOugiBag(Data.ougiSentences);
  function nextOugiSentence() { return ougiBag.next(); }
  function startOugiChant() {
    if (chant.active) return;
    if (!isOugiCombatMode(state.mode)) { showToast('오의는 전투 중에만 발동할 수 있어요. 게이지는 그대로예요.'); return; }
    if (state.ougi < 100) { showToast('奥義 게이지가 100%가 되면 발동할 수 있습니다! (길게 누르면 작문 오의)'); return; }
    const s = nextOugiSentence();
    // Fire first (0.65x): the quiz is a bonus, never a gate on the action.
    // Cycle 666: fire-first is not a completion -- claiming the
    // chant reward here paid full yen 600 before the quiz (even on
    // timeout) and endChant claimed a second slot on completion.
    unleashOugiAttack(0.65, '文章奥義 발동! 영창을 완성하면 추가타!', null, null, { reward: false });
    chant.tokens = s.tokens.slice(); chant.picked = 0; chant.wrongCount = 0; chant.lastWrongKey = ''; chant.lastWrongAt = 0; chant.tts = s.tts; // cycle 726
    chant.order = fairShuffle(s.tokens);
    chant.maxTime = combatAssistProfile(controlsSettings.combatAssist).chantTime;
    chant.timeLeft = chant.maxTime; chant.active = true; state.chantActive = true;
    chantMeaning.textContent = '뜻: ' + s.meaning + ' — 어순대로 탭!';
    chantStrip.classList.remove('hidden');
    renderChant();
  }
  function updateChant(rawDt) {
    if (!chant.active) return;
    chant.timeLeft -= rawDt;
    chantTimerEl.textContent = Math.max(0, chant.timeLeft).toFixed(1) + 's';
    chantBarFill.style.width = Math.max(0, (chant.timeLeft / chant.maxTime) * 100) + '%';
    if (chant.timeLeft <= 0) { showToast('영창 시간 초과 — 추가타는 다음 기회에'); endChant(false); }
  }

  function openOugiModal() {
    if (!isOugiCombatMode(state.mode)) {
      showToast('오의는 전투 중에만 발동할 수 있어요. 게이지는 그대로예요.');
      return;
    }
    if (state.ougi < 100) {
      showToast('奥義 게이지가 100%가 되면 발동할 수 있습니다!');
      return;
    }
    const s = nextOugiSentence();
    ougiTargetTokens = s.tokens.slice();
    ougiPicked = [];
    ougiWrongCount = 0;
    ougiLastWrongKey = ''; ougiLastWrongAt = 0; // cycle 726
    // Cycle 726: shuffle once per open. Re-shuffling on every pick
    // moved every chip after each correct tap, so the second tap
    // of a double-tap landed on a random chip and could count a
    // wrong pick (pending fail + decayed reward) never chosen;
    // it also made position memory useless. Stable order matches
    // the chant strip: the picked chip disables in place.
    ougiChipOrder = fairShuffle(ougiTargetTokens);
    ougiOpenedAt = performance.now();
    ougiMeaning.textContent = '뜻: ' + s.meaning;
    renderOugiUi(s.tts);

    // Sync writing mode panel
    const writeFeedback = document.getElementById('ougi-write-feedback');
    const writeInput = document.getElementById('ougi-write-input');
    if (writeFeedback) writeFeedback.innerHTML = '';
    if (writeInput) writeInput.value = '';
    switchOugiTab(ougiTabMode);

    ougiModal.classList.remove('hidden');
    Sound.ui();
  }

  function switchOugiTab(mode) {
    ougiTabMode = mode;
    const chipPane = document.getElementById('ougi-pane-chips');
    const writePane = document.getElementById('ougi-pane-write');
    if (chipPane) chipPane.classList.toggle('hidden', mode !== 'chips');
    if (writePane) writePane.classList.toggle('hidden', mode !== 'write');
    document.querySelectorAll('.ougi-mode-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.ougiMode === mode);
    });
  }

  function renderOugiUi(ttsStr) {
    ougiSlotsEl.innerHTML = '';
    ougiTargetTokens.forEach((tk, idx) => {
      const sp = document.createElement('div');
      sp.className = 'o-slot' + (ougiPicked[idx] ? ' filled' : '');
      sp.textContent = ougiPicked[idx] || '?';
      ougiSlotsEl.appendChild(sp);
    });

    if (ougiPicked.length === ougiTargetTokens.length) {
      applyOugiRecall(ougiTargetTokens);
      unleashOugiAttack(1.0, `文章奥義 발동! 「${ougiTargetTokens.join(' ')}」`, ttsStr, null, { wrongCount: ougiWrongCount });
      return;
    }

    ougiChoicesEl.innerHTML = '';
    const shuffled = ougiChipOrder.length === ougiTargetTokens.length
      ? ougiChipOrder : fairShuffle(ougiTargetTokens); // cycle 726
    shuffled.forEach((tk) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'o-chip';
      btn.textContent = tk;
      btn.disabled = ougiPicked.includes(tk);
      // Cycle 679: the modal opens while the long-press finger is
      // still down, so releasing it could click the chip that
      // rendered under the finger and count a wrong pick (pending
      // fail + decayed reward) the player never chose. A chip only
      // counts when its own fresh pointerdown armed it after the
      // opening window (cycle 677 guard); keyboard clicks pass the
      // time guard alone. Timestamp is per-open, so later tokens
      // are not delayed.
      let ougiArmed = false;
      btn.addEventListener('pointerdown', () => {
        ougiArmed = choiceClickAllowed(ougiOpenedAt, performance.now(), 1, true);
      });
      btn.addEventListener('click', (e) => {
        if (!choiceClickAllowed(ougiOpenedAt, performance.now(), e.detail, ougiArmed)) return;
        if (tk === ougiTargetTokens[ougiPicked.length]) {
          ougiPicked.push(tk);
          Sound.ui();
          renderOugiUi(ttsStr);
        } else {
          // Cycle 726: one double-tap on a wrong chip is one mistake.
          const wrongKey = ougiPicked.length + ':' + tk;
          const nowMs = performance.now();
          if (chipPickRepeatDecision(ougiLastWrongKey, ougiLastWrongAt, wrongKey, nowMs) === 'count') {
            ougiLastWrongKey = wrongKey; ougiLastWrongAt = nowMs;
            ougiWrongCount++; // cycle 661
            if (Study && Study.notePendingQuizFail) Study.notePendingQuizFail('chant'); // cycle 666
          }
          Sound.hit();
          showToast('어순이 다릅니다! 주어 → 목적어 → 동사 순으로 탭하세요.');
        }
      });
      ougiChoicesEl.appendChild(btn);
    });
  }

  // --- OTS CINEMATIC DIALOGUE (Dynamic Signs + Keigo Venues + Anime Encounters) ---
  /*DIALOGUE-GUARD-START*/
  // Cycle 34: a dialogue payload is only openable when it actually
  // carries choices. A dynamic sign whose quiz generator returned
  // null (data failed/empty) used to open the interactable itself as
  // a speaker-less, choice-less modal with no way out.
  function isValidDialoguePayload(payload) {
    return !!(payload && Array.isArray(payload.choices)
      && payload.choices.some((ch) => ch && (ch.jp || ch.kr)));
  }
  /*DIALOGUE-GUARD-END*/
  function closeDialogue() {
    dlgModal.classList.add('hidden');
    if (dlgFeedback) { dlgFeedback.textContent = ''; dlgFeedback.classList.add('hidden'); }
    if (Sound.stopVoice) Sound.stopVoice();
    state.activeDlg = null;
    if (state.mode === 'dialogue') {
      const back = state.prevMode;
      state.mode = (back && back !== 'dialogue' && back !== 'phone' && back !== 'title')
        ? back : 'world';
    }
    hudLayer.classList.remove('hidden');
    Sound.ui();
  }
  function openDialogue(item, dataReady) {
    // Cycle 631: both async re-entries below (deferred dataset, lazy
    // study-ui) revalidate via lazyRetryStillHere -- walking away,
    // changing zone, opening another surface, or dying while loading
    // used to pop the dialogue remotely / over the death modal. The
    // same guard now wraps the game.js withUI/ensureRpgThen openers
    // (NPC, vending, shop board/display/counter, quest, hub, map,
    // elevator, street/stamp/portal interact) that cycle 630's
    // study-ui intent capture could not cover, because when study-ui
    // itself is the lazy module the intent was captured after load.
    // Keigo/anime/grammar/idioms are deferred datasets (cycle 7): make
    // sure the one this dialogue needs is in before looking anything up.
    if (!dataReady && Study && Study.ensureData && item) {
      const need = item.venue ? 'keigo'
        : item.kind === 'anime_npc' ? 'anime'
        : item.dynamicSign ? ['grammar', 'idioms'] : null;
      if (need && !(Array.isArray(need) ? need : [need]).every((n) => Study.isDataLoaded(n))) {
        showToast('회화 자료를 불러오는 중…');
        Study.ensureData(need).then(lazyRetryStillHere(() => openDialogue(item, true)));
        return;
      }
    }
    if (item && (item.venue || item.kind === 'anime_npc') && Study && Study.db.loaded && !window.KotobaUI) {
      withUI(lazyRetryStillHere(() => openDialogue(item, true)));
      return;
    }
    if (item && item.venue && Study && Study.db.loaded && window.KotobaUI && window.KotobaUI.openKeigoModal) {
      const lesson = Study.getVenueKeigoLesson(item.venue);
      if (lesson) {
        state.prevMode = state.mode;
        state.mode = 'dialogue';
        state.activeDlg = item;
        hudLayer.classList.add('hidden');
        Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
        // Cycle 603: venue talk heal is once per day per venue (same
        // dailyTalk gate as NPC dialogue, cycle 20/597), not 30% on
        // every modal close. Full HP defers instead of burning it.
        const restore = (modalFailed) => {
          if (!modalFailed && Study.addNpcAffinity) {
            const aff = Study.addNpcAffinity('venue:' + item.venue, 0, {
              dailyTalk: true, healWanted: state.hp < state.maxHp
            });
            if (aff && aff.healAvailable) {
              state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * aff.healPct));
              setTimeout(() => showToast(` · 대화 회복 HP ${Math.round(aff.healPct * 100)}%`.replace(/^ · /, ''), 4200), 350);
            } else if (aff && aff.healDeferred) {
              setTimeout(() => showToast(' · 대화 회복은 필요할 때 받을 수 있어요 (오늘 기회 보존)'.replace(/^ · /, ''), 4200), 350);
            }
          }
          state.mode = 'world';
          hudLayer.classList.remove('hidden');
          updateHudBars();
        };
        // Cycle 291: a modal render throw must not strand the player
        // in dialogue mode with the HUD hidden.
        try { window.KotobaUI.openKeigoModal(lesson, () => restore(false), {
          questTown: 'shibuya',
          // Cycle 629: deferred lesson revalidates + aborts heal-free.
          onDeferAbort: () => restore(true),
          isStillValid: () => state.mode === 'dialogue' && state.activeDlg === item
        }); }
        catch (err) { console.error('Keigo modal failed', err); restore(true); }
        return;
      }
    }

    if (item && item.kind === 'anime_npc' && Study && Study.db.loaded && window.KotobaUI && window.KotobaUI.openAnimeModal) {
      const quotes = Study.db.animeQuotes;
      if (quotes.length) {
        const q = quotes[Math.floor(Math.random() * quotes.length)];
        state.prevMode = state.mode;
        state.mode = 'dialogue';
        state.activeDlg = item;
        hudLayer.classList.add('hidden');
        Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
        const restore = () => {
          state.mode = 'world';
          hudLayer.classList.remove('hidden');
          updateHudBars();
        };
        try { window.KotobaUI.openAnimeModal(q, restore, {
          questTown: 'shibuya',
          isStillValid: () => state.mode === 'dialogue' && state.activeDlg === item
        }); }
        catch (err) { console.error('Anime modal failed', err); restore(); }
        return;
      }
    }

    let payload = item;
    if (item && item.dynamicSign && Study && Study.db.loaded) {
      const dyn = Study.getSignQuiz();
      if (dyn) {
        payload = { ...item, ...dyn };
      }
    }

    // Cycle 34: never open an empty modal. Static fallback choices
    // (data.js billboard) still pass; a bare interactable does not.
    if (!isValidDialoguePayload(payload)) {
      showToast('지금은 이 대화를 불러올 수 없어요. 잠시 후 다시 시도해 주세요.', 3200);
      if (Study && Study.retryFailedData) Study.retryFailedData().catch(() => {});
      return;
    }

    state.prevMode = state.mode === 'dialogue' ? state.prevMode : state.mode;
    state.mode = 'dialogue';
    state.activeDlg = payload;
    hudLayer.classList.add('hidden');
    toastBanner.classList.add('hidden');
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    dlgSpeaker.textContent = String(payload.speaker || '왕왕이')
      .replace(/^[A-Z][A-Z ]*\/\/\s*/, '').replace('AI WANGWANG', '왕왕이');
    dlgHintText.textContent = payload.hint || '정확한 일본어 표현을 선택하세요!';
    dlgHintText.classList.add('hidden');
    const hintBtn = document.getElementById('btn-dlg-hint');
    if (hintBtn) { hintBtn.textContent = '힌트 보기'; hintBtn.setAttribute('aria-expanded', 'false'); }
    dlgJp.innerHTML = payload.jpHtml || '';
    dlgKr.innerHTML = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(payload.kr || '', Study.profile.pitchAccentOn) : (payload.kr || '');
    if (dlgFeedback) { dlgFeedback.textContent = ''; dlgFeedback.classList.add('hidden'); }
    dlgChoices.innerHTML = '';
    // Cycle 23: static NPC/sign choices store the correct answer
    // first — shuffle a copy at render (source data untouched).
    const dlgChoiceList = (payload.choices || []).slice();
    for (let i = dlgChoiceList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [dlgChoiceList[i], dlgChoiceList[j]] = [dlgChoiceList[j], dlgChoiceList[i]];
    }
    const sharedChoiceSub = dlgChoiceList.length > 1
      && dlgChoiceList.every((ch) => ch.kr === dlgChoiceList[0].kr);
    let dlgWrongCount = 0;
    const dlgOpenedAt = performance.now();
    dlgChoiceList.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dlg-choice-btn';
      b.innerHTML = `<span class="c-jp">${Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(ch.jp, Study.profile.pitchAccentOn) : (Study ? Study.escapeHtml(ch.jp) : ch.jp)}</span>`
        + (sharedChoiceSub || !ch.kr ? '' : `<span class="c-kr">${Study ? Study.escapeHtml(ch.kr) : ch.kr}</span>`);
      // Cycle 677: the context button opens this dialogue on
      // pointerdown, so the same tap's click could land on the
      // choice under the finger and auto-answer (same ghost click
      // fixed for dungeon quizzes in cycle 403). A choice only
      // counts when its own fresh pointerdown armed it after the
      // opening window; keyboard clicks (detail 0) pass the time
      // guard alone.
      let dlgArmed = false;
      b.addEventListener('pointerdown', () => {
        dlgArmed = choiceClickAllowed(dlgOpenedAt, performance.now(), 1, true);
      });
      b.addEventListener('click', (e) => {
        if (!choiceClickAllowed(dlgOpenedAt, performance.now(), e.detail, dlgArmed)) return;
        if (ch.correct) {
          Sound.parryOk();
          if (payload.kind === 'npc') state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3));
          if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
        window.ShibuyaDungeon.applyBossParryResult(true, {
          onHit: (hx, hz, dmg, kind, label) => spawnFloatingText(new THREE.Vector3(hx, 3.0, hz), label, kind)
        });
      }
      if (Study) {
            // Cycle 15: sign-quiz answer = recall event (due cards move
            // their FSRS schedule, reward-free; new words register).
            if (payload.srsWord && Study.submitCombatRecall) Study.submitCombatRecall(payload.srsWord, true, 'sign', { exposure: 'assisted' });
            else if (payload.srsWord) Study.registerWord(payload.srsWord);
            Study.profile.completed.signs = (Study.profile.completed.signs || 0) + 1;
            // Cycle 31: sign-quiz full reward capped per day; beyond
            // it only token XP, no yen/stamps, no QUIZ quest progress.
            // Cycle 658: a pass after wrong picks (elimination) only
            // claims the decayed tier and keeps the full slot.
            const signPlan = Study.claimDialogueQuizReward
              ? Study.claimDialogueQuizReward(payload.kind, dlgWrongCount)
              : { tier: 'full', reward: { xp: 15, stamps: 1, yen: 1000, purified: 6, questType: 'QUIZ' } };
            const r = Study.awardReward(signPlan.reward);
            dlgModal.classList.add('hidden');
            hudLayer.classList.remove('hidden');
            state.mode = 'world';
            handleStudyReward(r, signPlan.tier === 'full' ? ch.reply
              : signPlan.tier === 'none'
                ? `${ch.reply} (오늘 간판 보상은 다 받았어요.)`
                : signPlan.eliminated
                  ? `${ch.reply} (오답 뒤 정답이라 감쇠 보상 XP 5예요. 전액 보상은 첫 시도 정답에만 지급돼요.)`
                  : `${ch.reply} (오늘 간판 전액 보상은 다 받았어요. 감쇠 보상은 하루 5회까지 XP 5예요.)`);
            if (payload.onboardingNpc) advanceOnboarding('talk');
          } else {
            state.yen += 1000;
            state.purifiedPct = Math.min(100, state.purifiedPct + 8);
            dlgModal.classList.add('hidden');
            hudLayer.classList.remove('hidden');
            state.mode = 'world';
            showToast(ch.reply);
            updateHudBars();
          }
        } else {
          Sound.hit();
          dlgWrongCount += 1;
          if (Study && Study.notePendingQuizFail) Study.notePendingQuizFail(payload.kind === 'billboard' ? 'sign' : 'dialogue'); // cycle 666
          b.disabled = true;
          b.classList.add('wrong');
          // Cycle 32: first wrong pick is the signal (lapse / register
          // + activate / weakness log); repeat wrong clicks in the
          // same dialogue do not re-record.
          if (Study && payload.srsWord && Study.submitCombatRecall && !payload._wrongRecorded) {
            payload._wrongRecorded = true;
            Study.submitCombatRecall(payload.srsWord, false, 'sign');
          }
          // Cycle 23 staged hint: example translation only after a
          // wrong pick (it often contains the answer meaning).
          if (payload.hintAfterWrong) dlgHintText.textContent = payload.hintAfterWrong;
            dlgHintText.classList.remove('hidden');
          // Cycle 34: the HUD is hidden during dialogue, so a toast
          // here was invisible. Show the reply inside the modal.
          if (dlgFeedback) {
            dlgFeedback.innerHTML = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(ch.reply || '아쉬워요! 힌트를 보고 다시 골라 보세요.', Study.profile.pitchAccentOn) : (ch.reply || '아쉬워요! 힌트를 보고 다시 골라 보세요.');
            dlgFeedback.classList.remove('hidden');
          } else {
            showToast(ch.reply);
          }
        }
      });
      dlgChoices.appendChild(b);
    });
    dlgModal.classList.remove('hidden');
    Sound.playVoice(payload.audio || null, payload.tts);
  }

  // --- 1ST-PERSON 3D VOXEL PHYSICS PURGE ---
  function buildPurgeArena() {
    while (purgeGroup.children.length > 0) purgeGroup.remove(purgeGroup.children[0]);
    state.purge.voxels = [];
    state.purge.debris = [];
    state.purge.bolts = [];
    state.purge.destroyed = 0;
    state.purge.score = 0;
    state.purge.timer = 120;
    state.purge.rewarded = false;
    // Cycle 63: each run gets a fresh token so a previous run's
    // delayed exit timer can never yank the player out of this run
    // (or out of whatever mode they moved on to).
    state.purge.runId = (state.purge.runId || 0) + 1;
    state.purge.yaw = 0;
    state.purge.pitch = 0.01;

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), Toon.toonMat(0x161d36));
    floor.rotation.x = -Math.PI / 2;
    purgeGroup.add(floor);

    const gridHelper = new THREE.GridHelper(36, 18, 0x8fb4c2, 0x263259);
    gridHelper.position.y = 0.02;
    purgeGroup.add(gridHelper);

    const pL = Toon.makeOutlinedMesh(new THREE.BoxGeometry(1.4, 9.5, 2.2), 0x222c4f, {}, 1.05);
    pL.position.set(-6.4, 4.75, -10);
    const pR = pL.clone();
    pR.position.x = 6.4;
    const lintel = Toon.makeOutlinedMesh(new THREE.BoxGeometry(14.5, 1.5, 2.4), 0x1a2240, { emissive: 0xd96c75, emissiveIntensity: 0.35 }, 1.04);
    lintel.position.set(0, 9.6, -10);
    purgeGroup.add(pL, pR, lintel);

    // Subway Station Overhead Sign
    const subTex = Toon.makeBillboardTexture('渋谷駅 B1', 'PURGE SEAL [閉]', '#5b9db8', '#111630');
    const subSign = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.7), new THREE.MeshBasicMaterial({ map: subTex }));
    subSign.position.set(0, 8.95, -8.72);
    purgeGroup.add(subSign);

    const cols = 12;
    const rows = 8;
    const voxelGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
    const pattern = [
      '001111111100',
      '001001100100',
      '001111111100',
      '001000000100',
      '001011110100',
      '001001100100',
      '001010100100',
      '001000000100'
    ];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const isCore = pattern[r][c] === '1';
        const colHex = isCore ? 0xd96c75 : ((r + c) % 2 === 0 ? 0x2c3969 : 0x212c54);
        const mesh = Toon.makeOutlinedMesh(
          voxelGeo,
          colHex,
          { emissive: isCore ? 0xd96c75 : 0x000000, emissiveIntensity: isCore ? 0.6 : 0 },
          1.07
        );
        mesh.position.set((c - (cols - 1) / 2) * 0.96, 0.65 + (rows - 1 - r) * 0.96, -10);
        purgeGroup.add(mesh);
        state.purge.voxels.push({ mesh, isCore, alive: true });
      }
    }
    state.purge.totalVoxels = state.purge.voxels.length;
  }

  // Cycle 63: purge exit is delayed 1.8s so the reward toast can be
  // read, but the old bare setTimeout fired unconditionally — leaving
  // manually and entering another mode (or re-entering purge) inside
  // the window got the player teleported back to the world mid-mode.
  // Capture the run token and only return if this exact run is still
  // the active purge; while a pause menu is open, defer like the boss
  // victory return instead of closing the menu under the player.
  function schedulePurgeReturn() {
    const runId = state.purge.runId;
    const attempt = () => {
      if (state.mode !== 'purge' || state.purge.runId !== runId) return;
      if (typeof isUiPauseOpen === 'function' && isUiPauseOpen()) {
        setTimeout(attempt, 700);
        return;
      }
      returnToWorld();
    };
    setTimeout(attempt, 1800);
  }

  function enterPurgeMode() {
    enterZone('purge', {
      skipStandUp: true,
      skipClear: ['interior', 'outskirts', 'dungeon'],
      build: () => { buildPurgeArena(); },
      onAfterHud: () => { updatePurgeHud(); }
    });
  }

  function updatePurgeHud() {
    const pct = Math.round((state.purge.destroyed / Math.max(1, state.purge.totalVoxels)) * 100);
    setGauge(purgeFill, pct);
    purgeScoreEl.textContent = state.purge.score.toLocaleString() + ' PTS';
    const m = Math.floor(state.purge.timer / 60);
    const s = Math.floor(state.purge.timer % 60);
    purgeTimerEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function firePurgeBolt() {
    const slot = Data.purgeSlots[state.selectedPurgeIdx];
    Sound.slash();
    state.purge.recoil = 0.22;

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
    const origin = camera.position.clone().add(new THREE.Vector3(0.32, -0.2, -0.4).applyQuaternion(camera.quaternion));
    const bolt = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 10, 8),
      new THREE.MeshBasicMaterial({ color: slot.color })
    );
    Toon.addOutline(bolt, 1.18, 0x070a14);
    bolt.position.copy(origin);
    purgeGroup.add(bolt);
    state.purge.bolts.push({ mesh: bolt, dir, speed: 46, radius: slot.radius + 0.4, color: slot.color, life: 1.5 });
  }

  function shatterVoxelsAt(impactPos, radius, colorHex) {
    let hitCount = 0;
    const hiragana = ['あ', 'の', 'つ', 'り', '言', '解'];
    state.purge.voxels.forEach((v) => {
      if (!v.alive) return;
      if (v.mesh.position.distanceTo(impactPos) <= radius) {
        v.alive = false;
        hitCount++;
        state.purge.destroyed++;
        state.purge.score += v.isCore ? 250 : 120;
        const push = v.mesh.position.clone().sub(impactPos).normalize();
        state.purge.debris.push({
          mesh: v.mesh,
          vx: push.x * (6 + Math.random() * 6) + (Math.random() - 0.5) * 4,
          vy: 4.5 + Math.random() * 6,
          vz: push.z * (4 + Math.random() * 6) + 3.2,
          rx: (Math.random() - 0.5) * 11,
          ry: (Math.random() - 0.5) * 11,
          life: 2.4
        });
      }
    });
    if (hitCount > 0) {
      Sound.shatter();
      state.shake = 0.22;
      state.combo += hitCount;
      state.comboTimer = 3.5;
      spawnShockRing(impactPos, colorHex, 4.2);
      spawnFloatingText(impactPos, `${hiragana[Math.floor(Math.random() * hiragana.length)]} +${hitCount * 150}`, 'crit');
      updatePurgeHud();
      updateHudBars();

      // Cycle 31: one reward per purge run. Without the guard every
      // extra hit inside the 1.8s exit window re-paid the full
      // reward; the daily slot also decays repeat clears to XP 5.
      if (!state.purge.rewarded && state.purge.destroyed >= state.purge.totalVoxels * 0.72) {
        state.purge.rewarded = true;
        if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
        window.ShibuyaDungeon.applyBossParryResult(true, {
          onHit: (hx, hz, dmg, kind, label) => spawnFloatingText(new THREE.Vector3(hx, 3.0, hz), label, kind)
        });
      }
      let purgeFull = true;
      if (Study) {
          purgeFull = !Study.claimRewardSlot
            || Study.claimRewardSlot('purge', Study.PURGE_FULL_REWARD_PER_DAY || 1);
          const travelWords = Study.db.vocab.filter((w) => w.category === 'travel');
          const picked = purgeFull && travelWords.length ? travelWords[Math.floor(Math.random() * travelWords.length)] : null;
          if (picked) {
            Study.registerWord({
              word: picked.word, reading: picked.reading, meaning: picked.meaning,
              exampleJa: picked.exampleJa, exampleKo: picked.exampleKo, source: '지하철 봉인 정화'
            });
          }
          const purgeDecay = purgeFull || !Study.claimDecayedReward
            ? null : Study.claimDecayedReward('purge');
          const r = purgeFull
            ? Study.awardReward({ xp: 35, stamps: 2, yen: 2000, purified: 18, questType: 'HUNT' })
            : Study.awardReward({ xp: purgeDecay ? purgeDecay.reward.xp : 5 });
          handleStudyReward(r, purgeFull
            ? `渋谷駅 [閉] 봉인 정화! (+35 XP, 스탬프 +2${picked ? `, 「${picked.word}」 도감 등록` : ''})`
            : purgeDecay && purgeDecay.tier === 'none'
              ? '渋谷駅 [閉] 봉인 정화! (오늘 봉인 보상은 다 받았어요)'
              : '渋谷駅 [閉] 봉인 정화! (오늘 전액 보상은 이미 받았어요. XP +5)');
        } else {
          state.yen += 2000;
          state.purifiedPct = Math.min(100, state.purifiedPct + 25);
          showToast('渋谷駅 [閉] 봉인 정화 완료! (+¥2,000)');
        }
        spawnSealPurgeVfx(sealPurgeVfxPlan({
          complete: true,
          pct: (state.purge.destroyed / Math.max(1, state.purge.totalVoxels)) * 100,
          firstToday: purgeFull
        }));
        schedulePurgeReturn();
      }
    }
  }

  // --- 3D BOSS ARENA (METRO OVERLORD) ---
  // Cycle 9 telegraph contract (same as dungeon): every pattern snapshots
  // its direction/gap at wind-up start, shows a floor sector/disc whose
  // fill grows as the timer runs out, and fires from that snapshot —
  // stepping out of the shown shape is always safe. Fan arc geometry is
  // rebuilt per frame in world XZ (boss never moves, group never rotates).
  const BOSS_FAN_SEGMENTS = 36;
  function makeBossFanGeometry() {
    const positions = new Float32Array((BOSS_FAN_SEGMENTS + 2) * 3);
    // Cycle 19: uv so the stripe alphaMap (telegraph pattern) can map.
    const uvs = new Float32Array((BOSS_FAN_SEGMENTS + 2) * 2);
    const index = [];
    for (let i = 0; i < BOSS_FAN_SEGMENTS; i++) index.push(0, i + 1, i + 2);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(index);
    return geo;
  }
  function setBossFanArc(geo, centerAngle, halfAngle, radius) {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    pos.setXYZ(0, 0, 0, 0);
    if (uv) uv.setXY(0, 0.5, 0.5);
    for (let i = 0; i <= BOSS_FAN_SEGMENTS; i++) {
      const a = centerAngle - halfAngle + (i / BOSS_FAN_SEGMENTS) * halfAngle * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      pos.setXYZ(i + 1, x, 0, z);
      if (uv) uv.setXY(i + 1, 0.5 + x / (radius * 2), 0.5 + z / (radius * 2));
    }
    pos.needsUpdate = true;
    if (uv) uv.needsUpdate = true;
    geo.computeBoundingSphere();
  }
  function hideBossTelegraph() {
    const t = state.boss.tele;
    if (!t) return;
    t.fanMat.opacity = 0;
    t.fanFillMat.opacity = 0;
    t.fanFill.scale.setScalar(0.001);
    t.discMat.opacity = 0;
    t.ringMat.opacity = 0;
  }
  function cancelBossWindup() {
    state.boss.windup = null;
    hideBossTelegraph();
  }
  function showBossTelegraph(w, progress) {
    const b = state.boss;
    const t = b.tele;
    if (!t) return;
    const p = Math.max(0, Math.min(1, progress));
    if (w.kind === 'aimed' || w.kind === 'radial') {
      const centerA = w.kind === 'aimed' ? w.baseA : w.gapA + Math.PI;
      const halfAngle = w.kind === 'aimed' ? ((w.shots - 1) / 2) * 0.2 + 0.09 : Math.PI - 0.4;
      const radius = w.kind === 'aimed' ? 12.5 : 8.0;
      const color = w.kind === 'aimed' ? 0xffca28 : 0xd96c75;
      setBossFanArc(t.fanGeo, centerA, halfAngle, radius);
      t.fan.position.set(b.x, 0.06, b.z);
      t.fanFill.position.set(b.x, 0.075, b.z);
      t.fanMat.color.setHex(color);
      t.fanMat.opacity = 0.16 + 0.14 * p;
      t.fanFillMat.color.setHex(color);
      t.fanFillMat.opacity = 0.36;
      t.fanFill.scale.setScalar(Math.max(0.001, p));
    } else {
      // Spiral: rotating twin streams have no fixed direction to promise;
      // the filling disc promises *when* the barrage starts.
      const radius = 5.5;
      t.disc.position.set(b.x, 0.06, b.z);
      t.ring.position.set(b.x, 0.075, b.z);
      t.discMat.color.setHex(0x8fb4c2);
      t.discMat.opacity = 0.34;
      t.disc.scale.set(Math.max(0.001, radius * p), Math.max(0.001, radius * p), 1);
      t.ringMat.color.setHex(0x8fb4c2);
      t.ringMat.opacity = 0.85;
      t.ring.scale.set(radius, radius, 1);
    }
  }

  function buildBossArena() {
    while (bossGroup.children.length > 0) bossGroup.remove(bossGroup.children[0]);
    state.boss.orbs = [];

    const floor = new THREE.Mesh(new THREE.CircleGeometry(32, 36), Toon.toonMat(0x1a1536));
    floor.rotation.x = -Math.PI / 2;
    bossGroup.add(floor);

    const grid = new THREE.GridHelper(48, 24, 0xd96c75, 0x2d2159);
    grid.position.y = 0.03;
    bossGroup.add(grid);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(23.5, 24.8, 40),
      new THREE.MeshBasicMaterial({ color: 0xd96c75, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.05;
    bossGroup.add(ring);

    // Dramatic Spotlight on Boss
    const bossSpot = new THREE.PointLight(0xff4da6, 4.5, 36);
    bossSpot.position.set(0, 10, 2);
    bossGroup.add(bossSpot);

    const bossFill = new THREE.PointLight(0x8fb4c2, 3.0, 32);
    bossFill.position.set(-8, 7, 4);
    bossGroup.add(bossFill);

    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const pil = Toon.makeOutlinedMesh(new THREE.BoxGeometry(2.0, 16, 2.0), 0x251d4a, { emissive: 0x450d42, emissiveIntensity: 0.45 }, 1.05);
      pil.position.set(Math.cos(ang) * 25, 8, Math.sin(ang) * 25);
      bossGroup.add(pil);
    }

    const bModel = Toon.buildBoss3D();
    bModel.group.position.set(0, 0, -4.5);
    bossGroup.add(bModel.group);
    state.boss.model = bModel;

    // Cycle 9 telegraph meshes (fan sector + fill, disc + ring), hidden
    // until a pattern wind-up starts. Rebuilt with the arena each entry.
    const fanGeo = makeBossFanGeometry();
    const fanMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, alphaMap: controlsSettings.telePattern ? telegraphStripeTexture() : null });
    const fan = new THREE.Mesh(fanGeo, fanMat);
    fan.renderOrder = 2;
    fan.frustumCulled = false;
    bossGroup.add(fan);
    const fanFillMat = new THREE.MeshBasicMaterial({ color: 0xd96c75, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, alphaMap: controlsSettings.telePattern ? telegraphStripeTexture() : null });
    const fanFill = new THREE.Mesh(fanGeo, fanFillMat);
    fanFill.renderOrder = 3;
    fanFill.frustumCulled = false;
    fanFill.scale.setScalar(0.001);
    bossGroup.add(fanFill);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x8fb4c2, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, alphaMap: controlsSettings.telePattern ? telegraphStripeTexture() : null });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 36), discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.renderOrder = 2;
    bossGroup.add(disc);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8fb4c2, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
    const teleRing = new THREE.Mesh(new THREE.RingGeometry(0.92, 1, 36), ringMat);
    teleRing.rotation.x = -Math.PI / 2;
    teleRing.renderOrder = 3;
    bossGroup.add(teleRing);
    state.boss.tele = { fan, fanMat, fanFill, fanFillMat, fanGeo, disc, discMat, ring: teleRing, ringMat };
    state.boss.windup = null;
  }

  function updateBossHud() {
    const weakEl = Data.elements[state.boss.weakIdx];
    bossTagEl.textContent = state.boss.staggeredTimer > 0 ? 'STAGGER!' : 'BOSS';
    bossNameEl.textContent = 'METRO OVERLORD';
    bossWeakEl.textContent = `弱: ${weakEl.kanji} (${weakEl.label})`;
    setGauge(bossHpFill, (state.boss.hp / state.boss.maxHp) * 100);
    setGauge(bossStaggerFill, state.boss.stagger);
  }

  // Boss victory + stagger trigger shared by slash / ougi / pet / parry
  // (cycle 6 bugfix: pet killing blow called an undefined function, and
  // stagger reaching 100 never started the groggy window).
  let bossVictoryDone = false;
  function handleBossVictory() {
    if (bossVictoryDone) return;
    bossVictoryDone = true;
    state.boss.spiralLeft = 0;
    cancelBossWindup();
    // Cycle 437: the METRO OVERLORD chamber is the game's final
    // boss, but victory was only a parry blip + toast, weaker than
    // ordinary dungeon bosses (cycle 429). Reuse the grand final-
    // boss celebration (gold circle/rose/arrow rain + fanfare
    // applause); same-day repeats stay smaller like the reward.
    const bossFull = !Study || !Study.claimRewardSlot
      || Study.claimRewardSlot('boss', Study.BOSS_FULL_REWARD_PER_DAY || 1);
    // Cycle 617: boss re-kill decay (yen 2400) was uncapped.
    const bossDecay = bossFull || !Study || !Study.claimDecayedReward
      ? null : Study.claimDecayedReward('boss');
    spawnBossDefeatVfx(bossDefeatVfxPlan({
      defeated: true, dungeonId: 'shibuya', floor: 20,
      firstToday: bossFull, overlord: true
    }));
    if (Study) {
      // Cycle 31: same-day repeat kills decay (yen x0.4, no stamps,
      // XP x0.4, no quest progress). First clear of the day is full.
      const r = bossFull
        ? Study.awardReward({ xp: 60, stamps: 4, yen: 6000, purified: 20, questType: 'HUNT' })
        : Study.awardReward(bossDecay ? bossDecay.reward : { xp: 24, yen: 2400, purified: 8 });
      handleStudyReward(r, bossFull
        ? 'METRO OVERLORD 격파! (+60 XP, 스탬프 +4, +¥6,000)'
        : bossDecay && bossDecay.tier === 'none'
          ? 'METRO OVERLORD 재격파! (오늘 보스 보상은 다 받았어요)'
          : 'METRO OVERLORD 재격파! (오늘 전액 보상은 이미 받았어요. +24 XP, +¥2,400)');
    } else {
      state.yen += 6000;
      state.purifiedPct = 100;
      showToast('METRO OVERLORD 격파! 시부야 해방 완료! (+¥6,000)');
    }
    queueDefeatShare(defeatPhotoMeta('METRO OVERLORD', '메트로 오버로드', 0));
    // Cycle 67: same run-token + pause-defer pattern as the cycle 63
    // purge exit. The bare timer used to force-close the phone and
    // teleport the player even after a manual exit into another
    // mode; now leaving/dying/re-entering bumps bossReturnRunId
    // (clearCombatQuizState) and any open pause UI defers the return.
    const runId = ++bossReturnRunId;
    const scheduleReturn = () => {
      if (bossReturnRunId !== runId || state.mode !== 'boss') return;
      if ((photoDialog && photoDialog.open)
        || (typeof isUiPauseOpen === 'function' && isUiPauseOpen())) {
        setTimeout(scheduleReturn, 700);
        return;
      }
      returnToWorld();
    };
    setTimeout(scheduleReturn, 2400);
  }
  function checkBossStagger() {
    const b = state.boss;
    if (b.hp > 0 && b.stagger >= 100 && b.staggeredTimer <= 0) {
      b.staggeredTimer = 4.5;
      b.spiralLeft = 0;
      cancelBossWindup();
      state.shake = Math.max(state.shake, 0.35);
      spawnShockRing(new THREE.Vector3(b.x, 2.0, b.z), 0x8fb4c2, 11.0);
      spawnFloatingText(new THREE.Vector3(b.x, 5.4, b.z), 'STAGGER BREAK!', 'break');
      Sound.kanjiBreak();
      updateBossHud();
    }
  }

  function enterBossMode() {
    // Cycle 349: bosses live in dungeons only. The METRO OVERLORD
    // chamber opens from the Shibuya dungeon 20F ladder (after the
    // floor boss falls) or as a death retry inside the chamber.
    const fromDungeonFinal = state.mode === 'dungeon'
      && (state.dungeonId || 'shibuya') === 'shibuya' && state.dungeonFloor === 20;
    if (!fromDungeonFinal && state.mode !== 'boss') {
      showToast('보스는 던전 안에 있어요. 시부야 지하 미궁 20층 보스방에서 도전하세요.', 4200);
      openDungeonElevatorModal({ fromInside: false });
      return;
    }
    // Parry challenges draw from deferred anime/keigo data; fetch in the
    // background now so the first parry is not the built-in fallback.
    if (Study && Study.ensureData) Study.ensureData('anime', 'keigo');
    enterZone('boss', {
      skipStandUp: true,
      skipClear: ['interior', 'outskirts', 'dungeon'],
      build: () => {
        buildBossArena();
        state.boss.maxHp = Math.round(600 * enemyScale().hpMult);
        state.boss.hp = state.boss.maxHp;
        state.boss.stagger = 0;
        state.boss.staggeredTimer = 0;
        state.boss.x = 0;
        state.boss.z = -4.5;
        state.boss.attackTimer = 1.6;
        state.boss.parryTimer = 6.5;
        state.boss.parryActive = false;
        bossVictoryDone = false;
        // Cycle 31: snapshot repeat-day at entry so parry rewards decay
        // with the victory reward on same-day repeats, while the killing
        // parry of the day's first clear still pays full.
        state.boss.repeatDay = !!(Study && Study.rewardSlotCount
          && Study.rewardSlotCount('boss') >= (Study.BOSS_FULL_REWARD_PER_DAY || 1));
        state.boss.phase = 1;
        state.boss.patternIdx = 0;
        state.boss.spiralLeft = 0;
        state.boss.spiralTimer = 0;
        state.boss.spiralAngle = 0;
        state.boss.windup = null;
      },
      onAfterHud: () => { updateBossHud(); }
    });
  }

  function triggerBossParry() {
    if ((state.mode !== 'boss' && state.mode !== 'dungeon') || state.boss.parryActive) return;
    let pData = (Study && Study.db.loaded) ? Study.getBossParryChallenge() : null;
    if (!pData) pData = Data.bossParries[state.boss.parryIdx % Data.bossParries.length];
    state.boss.parryIdx++;
    state.boss.parryActive = true;
    const assist = combatAssistProfile(controlsSettings.combatAssist);
    state.boss.parryCountdown = assist.parryTime;
    state.boss.parryMaxCountdown = assist.parryTime;
    state.boss.parryPerfectWindow = assist.perfectWindow;
    state.boss.parryElapsed = 0;
    state.boss.parryData = pData;

    parryBossLine.innerHTML = pData.bossHtml;
    parryBossKr.innerHTML = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(pData.kr || '', Study.profile.pitchAccentOn) : (pData.kr || '');
    parryChoices.innerHTML = '';
    // Cycle 23: shuffle at render so the built-in fallback parries
    // (correct first in data.js) are covered too.
    const parryChoiceList = pData.choices.slice();
    for (let i = parryChoiceList.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [parryChoiceList[i], parryChoiceList[j]] = [parryChoiceList[j], parryChoiceList[i]];
    }
    const parryOpenedAt = performance.now();
    parryChoiceList.forEach((ch) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'parry-btn';
      b.innerHTML = `<span class="p-tag">${Study ? Study.escapeHtml(ch.tag) : ch.tag}</span><span class="p-jp">${Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(ch.jp, Study.profile.pitchAccentOn) : (Study ? Study.escapeHtml(ch.jp) : ch.jp)}</span>`;
      // Cycle 677: parry modal appears on a timer mid-combat; a
      // tap already in flight (attack button) must not auto-answer.
      let parryArmed = false;
      b.addEventListener('pointerdown', () => {
        parryArmed = choiceClickAllowed(parryOpenedAt, performance.now(), 1, true);
      });
      b.addEventListener('click', (e) => {
        if (!choiceClickAllowed(parryOpenedAt, performance.now(), e.detail, parryArmed)) return;
        resolveParry(ch.correct);
      });
      parryChoices.appendChild(b);
    });
    parryModal.classList.remove('hidden');
    Sound.playVoice(pData.audio || null, pData.tts);
  }

  function resolveParry(success) {
    // Cycle 67: one resolution per parry — a second click/timeout
    // after the first must not pay or punish twice.
    if (!state.boss.parryActive) return;
    const pData = state.boss.parryData;
    // Cycle 32: 2.5s explanation dwell after every parry resolution.
    state.boss.explainDwell = 2.5;
    const perfect = success && (state.boss.parryElapsed || 0) <= (state.boss.parryPerfectWindow || 4.0);
    state.boss.parryActive = false;
    parryModal.classList.add('hidden');
    if (success) {
      state.shake = perfect ? 0.42 : 0.3;
      state.ougi = Math.min(100, state.ougi + (perfect ? 35 : 20));
      if (state.mode === 'boss') {
        // World boss only: dungeon parry must not touch this state.
        state.boss.stagger = 100;
        state.boss.staggeredTimer = perfect ? 6.0 : 3.5;
        cancelBossWindup();
        state.boss.hp = Math.max(0, state.boss.hp - Math.round(state.boss.maxHp * (perfect ? 0.16 : 0.10)));
        spawnShockRing(new THREE.Vector3(state.boss.x, 2.0, state.boss.z), 0x8fb4c2, 12.0);
        spawnFloatingText(new THREE.Vector3(state.boss.x, 5.2, state.boss.z), perfect ? 'PERFECT PARRY! STAGGER!' : 'GOOD PARRY!', 'break');
        if (state.boss.hp <= 0) handleBossVictory();
      } else if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
        window.ShibuyaDungeon.applyBossParryResult(true, {
          onHit: (hx, hz, dmg, kind, label) => spawnFloatingText(new THREE.Vector3(hx, 3.0, hz), label, kind)
        }, { perfect });
        spawnFloatingText(new THREE.Vector3(state.player.x, 3.0, state.player.z), perfect ? 'PERFECT PARRY!' : 'GOOD PARRY!', 'break');
      }
      if (Study) {
        if (pData && Array.isArray(pData.srsWords)) {
          // Cycle 15/32/37: parry success = recall of the one tested
          // item (srsWord), not the whole lesson vocab. The rest only
          // registers into the deck, schedule untouched.
          // Cycle 79: an explicit null srsWord means "no tested
          // vocab item" (anime strict match) — do not fall back to
          // a representative word and lapse it on a miss.
          const sig = ('srsWord' in pData) ? pData.srsWord
            : (Study.pickQuizSignalWord
              ? Study.pickQuizSignalWord(pData.srsWords,
                  [(pData.choices || []).find((c) => c.correct) || {}].map((c) => c.jp))
              : pData.srsWords[0]);
          // Cycle 58: the quote/first line and its Korean translation
          // are on screen before answering (anime answer verbatim in
          // the quote 24/32, keigo 134/700) — exposed, not clean
          // recall. Correct only logs; a due card stays due.
          if (Study.recordQuizOutcome && sig) {
            Study.recordQuizOutcome([sig], true, 'parry', { exposure: 'exposed' });
          }
          pData.srsWords.forEach((w) => { if (!sig || (Study.deckKeyForEntry ? Study.deckKeyForEntry(w) !== Study.deckKeyForEntry(sig) : w.word !== sig.word)) Study.registerWord(w); });
        }
        Study.profile.completed.parries = (Study.profile.completed.parries || 0) + 1;
        // Cycle 31: world-boss parries decay on a repeat day (yen
        // x0.4, no stamps, XP x0.4).
        // Cycle 67: dungeon parries had no decay at all and the boss
        // cannot die to parry damage, so the 15s re-trigger farmed
        // full rewards forever. Full parry reward is now capped at
        // PARRY_FULL_REWARD_PER_DAY/day across world+dungeon (same
        // 5/day pattern as sign/chant); beyond it the same x0.4
        // decay applies. A repeat-day world parry is already decayed
        // and does not consume a full-reward slot.
        const parryRepeat = state.mode === 'boss' && state.boss.repeatDay;
        // Cycle 614: decayed parry paid yen/purification uncapped
        // every re-trigger; claimParryReward caps decay at XP-only
        // 5/day and pays nothing beyond it (stagger unchanged).
        const parryPlan = Study.claimParryReward
          ? Study.claimParryReward(parryRepeat)
          : { tier: 'full', reward: { xp: 20, stamps: 1, yen: 800, purified: 5, questType: 'QUIZ' } };
        const parryDecayed = parryPlan.tier !== 'full';
        const r = Study.awardReward(parryPlan.reward);
        const parryMsg = `${perfect ? 'PERFECT' : 'GOOD'} PARRY! (${parryPlan.tier === 'none' ? '오늘 패링 보상은 다 받았어요' : parryDecayed ? (parryRepeat ? '+8 XP, 반복 감쇠' : '+8 XP, 오늘 전액 보상은 이미 받았어요') : '+20 XP, 스탬프 +1'})${pData && pData.explanation ? ' — ' + pData.explanation : ''}`;
        spawnBossParryVfx(bossParryVfxPlan({
          success: true, perfect, decayed: parryDecayed,
          defeated: state.mode === 'boss' && state.boss.hp <= 0
        }));
        handleStudyReward(r, parryMsg);
        if (pData && pData.explanation) showToast(parryMsg, 6500);
      } else {
        spawnBossParryVfx(bossParryVfxPlan({
          success: true, perfect, decayed: false,
          defeated: state.mode === 'boss' && state.boss.hp <= 0
        }));
        showToast((perfect ? 'PERFECT' : 'GOOD') + ' PARRY! 보스가 그로기 상태에 빠졌습니다!');
      }
    } else {
      Sound.hit();
      if (Study && pData && Array.isArray(pData.srsWords) && Study.recordQuizOutcome) {
        // Cycle 37: miss signal is the one tested item only —
        // lapse/log an existing deck card, never register on a miss.
        const sig = ('srsWord' in pData) ? pData.srsWord
          : (Study.pickQuizSignalWord
            ? Study.pickQuizSignalWord(pData.srsWords,
                [(pData.choices || []).find((c) => c.correct) || {}].map((c) => c.jp))
            : pData.srsWords[0]);
        if (sig) {
          Study.recordQuizOutcome([sig], false, 'parry',
            { registerMissing: false, lapseNotDue: false, activateWaiting: false,
              exposure: 'exposed' });
        }
      }
      state.shake = 0.35;
      // Cycle 32: explanation dwell — toast stays 6.5s and combat
      // slows with brief invulnerability so it can actually be read.
      showToast('패링 실패!' + (pData && pData.explanation ? ' ' + pData.explanation : ' 언령파에 피격되었습니다.'), 6500);
      applyRpgDamage(22 * enemyScale().atkMult, state.mode === 'dungeon' ? '던전 수호자' : 'METRO OVERLORD');
    }
    // Dwell invulnerability starts after the fail damage lands, so
    // reading the explanation cannot chain into another hit.
    if (!state.dead) state.player.invuln = Math.max(state.player.invuln || 0, 2.5);
    updateBossHud();
    updateHudBars();
  }

  // Cycle 644: a throw inside a zone transition (builder, loader
  // enter, HUD apply) used to leave the transition lock stuck with
  // the fade/train overlay active forever -- every later door and
  // train transition silently no-opped until reload. The runner
  // owns the lock: the mid step and arrival callback run guarded,
  // the overlay always clears, the lock always releases, and
  // arrival rewards only fire when the transition succeeded.
  /*ZONE-TRANSITION-CORE-START*/
  function createZoneTransitionRunner(deps) {
    let transitioning = false;
    function runStep(fn) {
      try { fn(); return true; } catch (err) {
        try { deps.onError(err); } catch (_) { /* reporter must not wedge the lock */ }
        return false;
      }
    }
    function runDoorFade(midFn, overlay) {
      if (transitioning) return false;
      transitioning = true;
      if (!overlay) {
        try { return runStep(midFn); } finally { transitioning = false; }
      }
      let finished = false;
      const finish = () => {
        if (finished) return;
        finished = true;
        try { overlay.clear(); } finally { transitioning = false; }
      };
      try { overlay.show(); } catch (err) {
        try { deps.onError(err); } catch (_) { /* keep cleanup */ }
        finish();
        return false;
      }
      deps.schedule(() => {
        runStep(midFn);
        deps.schedule(finish, 120);
      }, 150);
      return true;
    }
    function runTrain(midFn, onArrive, delays, overlay) {
      if (transitioning) return false;
      transitioning = true;
      if (!overlay) {
        const ok = runStep(midFn);
        transitioning = false;
        if (ok && onArrive) runStep(onArrive);
        return ok;
      }
      let finished = false;
      const finish = (ok) => {
        if (finished) return;
        finished = true;
        try { overlay.clear(); } finally { transitioning = false; }
        if (ok && onArrive) runStep(onArrive);
      };
      try { overlay.show(); } catch (err) {
        try { deps.onError(err); } catch (_) { /* keep cleanup */ }
        finish(false);
        return false;
      }
      deps.schedule(() => {
        const ok = runStep(midFn);
        deps.schedule(() => finish(ok), delays.arrive);
      }, delays.travel);
      return true;
    }
    return {
      runDoorFade,
      runTrain,
      isTransitioning: () => transitioning
    };
  }
  /*ZONE-TRANSITION-CORE-END*/
  const zoneTransitionRunner = createZoneTransitionRunner({
    schedule: (fn, ms) => setTimeout(fn, ms),
    onError: (err) => {
      console.error('[zone-transition]', err);
      showToast('이동 중 문제가 생겼어요. 다시 시도해 주세요.', 4600);
    }
  });
  function runDoorFade(midFn) {
    return zoneTransitionRunner.runDoorFade(midFn, doorFade ? {
      show: () => doorFade.classList.add('active'),
      clear: () => doorFade.classList.remove('active')
    } : null);
  }

  function runTrainTransition(direction, midFn, onArrive) {
    if (zoneTransitionRunner.isTransitioning()) return;
    const reduced = isMotionReduced();
    const T = (s) => (window.KotobaI18n && window.KotobaI18n.locale !== 'ko' && window.KotobaI18n.t)
      ? window.KotobaI18n.t(s) : s;
    if (trainTransitionEl) {
      let car = '🚃';
      let route;
      let sub;
      if (direction === 'to_kyoto') {
        car = '🚅';
        route = T('東京・渋谷 (도쿄·시부야) → 京都駅 (교토역)');
        sub = T('도카이도 신칸센 노조미호로 교토로 이동 중…');
      } else if (direction === 'to_shibuya_from_kyoto') {
        car = '🚅';
        route = T('京都駅 (교토역) → 東京・渋谷 (도쿄·시부야)');
        sub = T('도카이도 신칸센 노조미호로 시부야역으로 이동 중…');
      } else if (direction === 'to_osaka_from_kyoto') {
        car = '🚃';
        route = T('京都駅 (교토역) → 大阪・道頓堀 (오사카 도톤보리)');
        sub = T('한큐·게이한 특급 전철로 오사카로 이동 중…');
      } else if (direction === 'to_kyoto_from_osaka') {
        car = '🚃';
        route = T('大阪・梅田駅 (오사카역) → 京都駅 (교토역)');
        sub = T('한큐·게이한 특급 전철로 교토역으로 이동 중…');
      } else if (direction === 'to_osaka') {
        car = '🚅';
        route = T('東京・渋谷 (도쿄·시부야) → 大阪・道頓堀 (오사카 도톤보리)');
        sub = T('도카이도 신칸센 노조미호로 오사카로 이동 중…');
      } else if (direction === 'to_shibuya_from_osaka') {
        car = '🚅';
        route = T('新大阪駅 (신오사카역) → 東京・渋谷 (도쿄·시부야)');
        sub = T('도카이도 신칸센 노조미호로 시부야역으로 이동 중…');
      } else if (direction === 'to_okinawa_from_osaka') {
        car = '✈️';
        route = T('関西空港 (간사이공항) → 那覇空港 (오키나와 나하)');
        sub = T('국내선 항공편으로 오키나와로 비행 중…');
      } else if (direction === 'to_osaka_from_okinawa') {
        car = '✈️';
        route = T('那覇空港 (오키나와 나하) → 関西空港 (오사카 간사이)');
        sub = T('국내선 항공편으로 오사카로 비행 중…');
      } else if (direction === 'to_okinawa') {
        car = '✈️';
        route = T('羽田空港 (도쿄 하네다) → 那覇空港 (오키나와 나하)');
        sub = T('국내선 항공편으로 오키나와로 비행 중…');
      } else if (direction === 'to_shibuya_from_okinawa') {
        car = '✈️';
        route = T('那覇空港 (오키나와 나하) → 羽田・渋谷 (도쿄·시부야)');
        sub = T('국내선 항공편으로 도쿄·시부야로 돌아가는 중…');
      } else if (direction === 'to_sapporo_from_okinawa') {
        car = '✈️';
        route = T('那覇空港 (오키나와 나하) → 新千歳空港 (삿포로 신치토세)');
        sub = T('국내선 항공편으로 눈의 도시 삿포로로 비행 중…');
      } else if (direction === 'to_okinawa_from_sapporo') {
        car = '✈️';
        route = T('新千歳空港 (삿포로 신치토세) → 那覇空港 (오키나와 나하)');
        sub = T('국내선 항공편으로 오키나와로 비행 중…');
      } else if (direction === 'to_sapporo') {
        car = '✈️';
        route = T('羽田空港 (도쿄 하네다) → 新千歳空港 (삿포로 신치토세)');
        sub = T('국내선 항공편으로 눈의 도시 삿포로로 비행 중…');
      } else if (direction === 'to_shibuya_from_sapporo') {
        car = '✈️';
        route = T('新千歳空港 (삿포로 신치토세) → 羽田・渋谷 (도쿄·시부야)');
        sub = T('국내선 항공편으로 도쿄·시부야로 돌아가는 중…');
      } else {
        const toAsakusa = direction !== 'to_shibuya';
        route = toAsakusa
          ? T('渋谷駅 (시부야역) → 浅草駅 (아사쿠사역)')
          : T('浅草駅 (아사쿠사역) → 渋谷駅 (시부야역)');
        sub = toAsakusa
          ? T('긴자선 전철로 아사쿠사로 이동 중…')
          : T('긴자선 전철로 시부야역으로 이동 중…');
      }
      return zoneTransitionRunner.runTrain(midFn, onArrive, {
        travel: reduced ? 160 : 540,
        arrive: reduced ? 120 : 480
      }, {
        show: () => {
          trainTransitionEl.innerHTML = `<div class="train-transition-track"><span class="train-transition-car" aria-hidden="true">${car}</span></div><div class="train-transition-route">${route}</div><div class="train-transition-sub">${sub}</div>`;
          trainTransitionEl.setAttribute('aria-hidden', 'false');
          trainTransitionEl.classList.add('active');
        },
        clear: () => {
          trainTransitionEl.classList.remove('active');
          trainTransitionEl.setAttribute('aria-hidden', 'true');
        }
      });
    }
    return zoneTransitionRunner.runTrain(midFn, onArrive,
      { travel: 0, arrive: 0 }, null);
  }

  function refreshAsakusaStationMarker() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('asakusa'));
    const spot = specialWorldSpots.find((s) => s.id === 'gate_asakusa_train');
    if (spot) {
      spot.subLabel = unlocked ? '아사쿠사 빠른 이동' : '아사쿠사행 표 사기';
      spot.marker = unlocked ? '銀座線 浅草行き (아사쿠사 빠른 이동)' : '銀座線 券売機 (아사쿠사행 표 사기)';
    }
    if (markerEls.gate_asakusa_train) {
      markerEls.gate_asakusa_train.textContent = unlocked
        ? '銀座線 浅草行き (아사쿠사 빠른 이동)'
        : '銀座線 券売機 (아사쿠사행 표 사기)';
    }
  }

  function triggerAsakusaStation() {
    if (state.dead || state.mode === 'title') return;
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('asakusa'));
    if (unlocked) {
      const goFast = () => runTrainTransition('to_asakusa', () => enterZone('asakusa', { from: 'world', useDoorFade: false }));
      const asDef = getZoneDef('asakusa');
      if (asDef && lazyGateZone(asDef, lazyRetryStillHere(goFast))) return;
      goFast();
      return;
    }
    const asDef = getZoneDef('asakusa');
    if (asDef && lazyGateZone(asDef, lazyRetryStillHere(() => triggerAsakusaStation()))) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => triggerAsakusaStation())); return; }
    const As = window.ShibuyaAsakusa;
    if (!As || !As.TRAIN_TICKET_LESSON) return;

    const prevMode = state.mode;
    state.prevMode = prevMode;
    state.mode = 'dialogue';
    hudLayer.classList.add('hidden');
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    let unlockedNow = false;
    const boardTrain = () => {
      state.mode = prevMode === 'dialogue' ? 'world' : prevMode;
      hudLayer.classList.remove('hidden');
      refreshAsakusaStationMarker();
      updateHudBars();
      runTrainTransition('to_asakusa', () => enterZone('asakusa', { from: 'world', useDoorFade: false }), takePendingRouteUnlockVfx);
    };

    window.KotobaUI.openKeigoModal(As.TRAIN_TICKET_LESSON, () => {
      if (unlockedNow) {
        boardTrain();
        return;
      }
      state.mode = prevMode === 'dialogue' ? 'world' : prevMode;
      hudLayer.classList.remove('hidden');
      updateHudBars();
      showToast('전철표 퀴즈를 맞히면 아사쿠사행 긴자선이 열려요!', 3800);
    }, {
      continueLabel: '🚃 아사쿠사행 전철 탑승하기',
      isStillValid: () => state.mode === 'dialogue', // cycle 629
      onQuizPass: () => {
        As.completeTrainUnlock(Study);
        unlockedNow = true;
        refreshAsakusaStationMarker();
        queueRouteUnlockVfx('asakusa');
        showToast('긴자선 아사쿠사행 개통! 이제 시부야↔아사쿠사 빠른 이동이 가능해요!', 4200);
      },
      onContinue: boardTrain
    });
  }

  function travelToAsakusa() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('asakusa'));
    if (unlocked) {
      triggerAsakusaStation();
      return;
    }
    const pos = state.asakusaStationPos;
    if (state.mode === 'world' && pos) {
      const d = Math.hypot(state.player.x - pos.x, state.player.z - pos.z);
      if (d <= 12) {
        triggerAsakusaStation();
        return;
      }
      if (window.ShibuyaNpcs && window.ShibuyaNpcs.setWaypoint) {
        window.ShibuyaNpcs.setWaypoint({
          id: 'gate_asakusa_train', x: pos.x, z: pos.z,
          name: '긴자선 아사쿠사 매표기', zone: '시부야역'
        });
      }
      showToast('시부야역 긴자선 매표기에서 전철표를 사면 아사쿠사가 열려요!', 4200);
      return;
    }
    returnToWorld();
    showToast('시부야역 긴자선 매표기에서 전철표를 사면 아사쿠사가 열려요!', 4200);
  }

  function refreshKyotoStationMarker() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('kyoto'));
    const spot = specialWorldSpots.find((s) => s.id === 'gate_kyoto_shinkansen');
    if (spot) {
      spot.subLabel = unlocked ? '교토 빠른 이동' : '교토행 신칸센 표 사기';
      spot.marker = unlocked ? '新幹線 京都行き (교토 빠른 이동)' : '新幹線 券売機 (교토행 표 사기)';
    }
    if (markerEls.gate_kyoto_shinkansen) {
      markerEls.gate_kyoto_shinkansen.textContent = unlocked
        ? '新幹線 京都行き (교토 빠른 이동)'
        : '新幹線 券売機 (교토행 표 사기)';
    }
  }

  function triggerKyotoStation() {
    if (state.dead || state.mode === 'title') return;
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('kyoto'));
    if (unlocked) {
      const goFast = () => runTrainTransition('to_kyoto', () => enterZone('kyoto', { from: 'world', useDoorFade: false }));
      const kyDef = getZoneDef('kyoto');
      if (kyDef && lazyGateZone(kyDef, lazyRetryStillHere(goFast))) return;
      goFast();
      return;
    }
    const kyDef = getZoneDef('kyoto');
    if (kyDef && lazyGateZone(kyDef, lazyRetryStillHere(() => triggerKyotoStation()))) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => triggerKyotoStation())); return; }
    const Ky = window.ShibuyaKyoto;
    if (!Ky || !Ky.SHINKANSEN_TICKET_LESSON) return;

    const prevMode = state.mode;
    state.prevMode = prevMode;
    state.mode = 'dialogue';
    hudLayer.classList.add('hidden');
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    let unlockedNow = false;
    const boardShinkansen = () => {
      state.mode = prevMode === 'dialogue' ? 'world' : prevMode;
      hudLayer.classList.remove('hidden');
      refreshKyotoStationMarker();
      updateHudBars();
      runTrainTransition('to_kyoto', () => enterZone('kyoto', { from: 'world', useDoorFade: false }), takePendingRouteUnlockVfx);
    };

    window.KotobaUI.openKeigoModal(Ky.SHINKANSEN_TICKET_LESSON, () => {
      if (unlockedNow) {
        boardShinkansen();
        return;
      }
      state.mode = prevMode === 'dialogue' ? 'world' : prevMode;
      hudLayer.classList.remove('hidden');
      updateHudBars();
      showToast('신칸센 매표 퀴즈를 맞히면 교토행 노조미호가 열려요!', 3800);
    }, {
      continueLabel: '🚅 교토행 신칸센 탑승하기',
      isStillValid: () => state.mode === 'dialogue', // cycle 629
      onQuizPass: () => {
        Ky.completeShinkansenUnlock(Study);
        unlockedNow = true;
        refreshKyotoStationMarker();
        queueRouteUnlockVfx('kyoto');
        showToast('도카이도 신칸센 교토행 개통! 이제 시부야↔교토 빠른 이동이 가능해요!', 4200);
      },
      onContinue: boardShinkansen
    });
  }

  function travelToKyoto() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('kyoto'));
    if (unlocked) {
      triggerKyotoStation();
      return;
    }
    const pos = state.kyotoStationPos;
    if (state.mode === 'world' && pos) {
      const d = Math.hypot(state.player.x - pos.x, state.player.z - pos.z);
      if (d <= 12) {
        triggerKyotoStation();
        return;
      }
      if (window.ShibuyaNpcs && window.ShibuyaNpcs.setWaypoint) {
        window.ShibuyaNpcs.setWaypoint({
          id: 'gate_kyoto_shinkansen', x: pos.x, z: pos.z,
          name: '신칸센 교토행 매표기', zone: '시부야역'
        });
      }
      showToast('시부야역 신칸센 매표기에서 표 사기 퀴즈를 통과하면 교토가 열려요!', 4200);
      return;
    }
    returnToWorld();
    showToast('시부야역 신칸센 매표기에서 표 사기 퀴즈를 통과하면 교토가 열려요!', 4200);
  }

  function triggerOsakaStation() {
    if (state.dead || state.mode === 'title') return;
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('osaka'));
    if (unlocked) {
      const fromKyoto = state.mode === 'kyoto';
      const dir = fromKyoto ? 'to_osaka_from_kyoto' : 'to_osaka';
      const fromKey = fromKyoto ? 'kyoto' : 'world';
      const goFast = () => runTrainTransition(dir, () => enterZone('osaka', { from: fromKey, useDoorFade: false }));
      const osDef = getZoneDef('osaka');
      if (osDef && lazyGateZone(osDef, lazyRetryStillHere(goFast))) return;
      goFast();
      return;
    }
    const osDef = getZoneDef('osaka');
    if (osDef && lazyGateZone(osDef, lazyRetryStillHere(() => triggerOsakaStation()))) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => triggerOsakaStation())); return; }
    const Os = window.ShibuyaOsaka;
    if (!Os || !Os.HANKYU_TICKET_LESSON) return;

    const prevMode = state.mode;
    state.prevMode = prevMode;
    state.mode = 'dialogue';
    hudLayer.classList.add('hidden');
    if (window.ShibuyaKyoto && window.ShibuyaKyoto.hideLabels) window.ShibuyaKyoto.hideLabels();
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    let unlockedNow = false;
    const boardHankyu = () => {
      state.mode = prevMode === 'dialogue' ? 'kyoto' : prevMode;
      hudLayer.classList.remove('hidden');
      if (window.ShibuyaKyoto && window.ShibuyaKyoto.refreshCompletionStates) {
        window.ShibuyaKyoto.refreshCompletionStates(Study);
      }
      updateHudBars();
      runTrainTransition('to_osaka_from_kyoto', () => enterZone('osaka', { from: 'kyoto', useDoorFade: false }), takePendingRouteUnlockVfx);
    };

    window.KotobaUI.openKeigoModal(Os.HANKYU_TICKET_LESSON, () => {
      if (unlockedNow) {
        boardHankyu();
        return;
      }
      state.mode = prevMode === 'dialogue' ? 'kyoto' : prevMode;
      hudLayer.classList.remove('hidden');
      if (state.mode === 'kyoto' && window.ShibuyaKyoto && window.ShibuyaKyoto.showLabels) {
        window.ShibuyaKyoto.showLabels();
      }
      updateHudBars();
      showToast('한큐·게이한 매표 퀴즈를 맞히면 오사카행 전철이 열려요!', 3800);
    }, {
      continueLabel: '🚃 오사카행 특급 전철 탑승하기',
      isStillValid: () => state.mode === 'dialogue', // cycle 629
      onQuizPass: () => {
        Os.completeHankyuUnlock(Study);
        unlockedNow = true;
        if (window.ShibuyaKyoto && window.ShibuyaKyoto.refreshCompletionStates) {
          window.ShibuyaKyoto.refreshCompletionStates(Study);
        }
        queueRouteUnlockVfx('osaka');
        showToast('한큐·게이한 오사카행 개통! 이제 오사카↔교토·시부야 빠른 이동이 가능해요!', 4200);
      },
      onContinue: boardHankyu
    });
  }

  function travelToOsaka() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('osaka'));
    if (unlocked) {
      triggerOsakaStation();
      return;
    }
    if (state.mode === 'kyoto') {
      const kp = window.ShibuyaKyoto && window.ShibuyaKyoto.OSAKA_TICKET_POS;
      if (kp && Math.hypot(state.player.x - kp.x, state.player.z - kp.z) <= 14) {
        triggerOsakaStation();
        return;
      }
      showToast('교토역 서쪽 한큐·게이한 매표기에서 표 사기 퀴즈를 통과하면 오사카가 열려요!', 4200);
      return;
    }
    const kyotoUnlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('kyoto'));
    if (kyotoUnlocked) {
      triggerKyotoStation();
      showToast('교토역의 한큐·게이한 매표기에서 오사카행 표 사기 퀴즈를 완료하세요!', 4200);
      return;
    }
    showToast('먼저 교토를 해금한 뒤, 교토역 한큐·게이한 매표기에서 오사카행 표를 사세요!', 4200);
  }

  function triggerOkinawaAirport() {
    if (state.dead || state.mode === 'title') return;
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('okinawa'));
    if (unlocked) {
      const fromOsaka = state.mode === 'osaka';
      const dir = fromOsaka ? 'to_okinawa_from_osaka' : 'to_okinawa';
      const fromKey = fromOsaka ? 'osaka' : 'world';
      const goFast = () => runTrainTransition(dir, () => enterZone('okinawa', { from: fromKey, useDoorFade: false }));
      const okDef = getZoneDef('okinawa');
      if (okDef && lazyGateZone(okDef, lazyRetryStillHere(goFast))) return;
      goFast();
      return;
    }
    const okDef = getZoneDef('okinawa');
    if (okDef && lazyGateZone(okDef, lazyRetryStillHere(() => triggerOkinawaAirport()))) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => triggerOkinawaAirport())); return; }
    const Ok = window.ShibuyaOkinawa;
    if (!Ok || !Ok.FLIGHT_TICKET_LESSON) return;

    const prevMode = state.mode;
    state.prevMode = prevMode;
    state.mode = 'dialogue';
    hudLayer.classList.add('hidden');
    if (window.ShibuyaOsaka && window.ShibuyaOsaka.hideLabels) window.ShibuyaOsaka.hideLabels();
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    let unlockedNow = false;
    const boardFlight = () => {
      state.mode = prevMode === 'dialogue' ? 'osaka' : prevMode;
      hudLayer.classList.remove('hidden');
      if (window.ShibuyaOsaka && window.ShibuyaOsaka.refreshCompletionStates) {
        window.ShibuyaOsaka.refreshCompletionStates(Study);
      }
      updateHudBars();
      runTrainTransition('to_okinawa_from_osaka', () => enterZone('okinawa', { from: 'osaka', useDoorFade: false }), takePendingRouteUnlockVfx);
    };

    window.KotobaUI.openKeigoModal(Ok.FLIGHT_TICKET_LESSON, () => {
      if (unlockedNow) {
        boardFlight();
        return;
      }
      state.mode = prevMode === 'dialogue' ? 'osaka' : prevMode;
      hudLayer.classList.remove('hidden');
      if (state.mode === 'osaka' && window.ShibuyaOsaka && window.ShibuyaOsaka.showLabels) {
        window.ShibuyaOsaka.showLabels();
      }
      updateHudBars();
      showToast('공항 카운터 탑승 수속 퀴즈를 맞히면 오키나와행 항공편이 열려요!', 3800);
    }, {
      continueLabel: '✈️ 오키나와 나하행 항공편 탑승하기',
      isStillValid: () => state.mode === 'dialogue', // cycle 629
      onQuizPass: () => {
        Ok.completeFlightUnlock(Study);
        unlockedNow = true;
        if (window.ShibuyaOsaka && window.ShibuyaOsaka.refreshCompletionStates) {
          window.ShibuyaOsaka.refreshCompletionStates(Study);
        }
        queueRouteUnlockVfx('okinawa');
        showToast('오키나와 항공편 개통! 이제 오키나와↔오사카·시부야 빠른 이동이 가능해요!', 4200);
      },
      onContinue: boardFlight
    });
  }

  function travelToOkinawa() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('okinawa'));
    if (unlocked) {
      triggerOkinawaAirport();
      return;
    }
    if (state.mode === 'osaka') {
      const ap = window.ShibuyaOsaka && window.ShibuyaOsaka.OKINAWA_AIRPORT_POS;
      if (ap && Math.hypot(state.player.x - ap.x, state.player.z - ap.z) <= 14) {
        triggerOkinawaAirport();
        return;
      }
      showToast('오사카역 서쪽 공항 카운터에서 비행기 표 사기 퀴즈를 통과하면 오키나와가 열려요!', 4200);
      return;
    }
    const osakaUnlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('osaka'));
    if (osakaUnlocked) {
      triggerOsakaStation();
      showToast('오사카역의 공항 카운터에서 오키나와행 비행기 표 사기 퀴즈를 완료하세요!', 4200);
      return;
    }
    showToast('먼저 오사카를 해금한 뒤, 오사카역 공항 카운터에서 오키나와행 비행기 표를 사세요!', 4200);
  }

  function triggerSapporoAirport() {
    if (state.dead || state.mode === 'title') return;
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('sapporo'));
    if (unlocked) {
      const fromOkinawa = state.mode === 'okinawa';
      const dir = fromOkinawa ? 'to_sapporo_from_okinawa' : 'to_sapporo';
      const fromKey = fromOkinawa ? 'okinawa' : 'world';
      const goFast = () => runTrainTransition(dir, () => enterZone('sapporo', { from: fromKey, useDoorFade: false }));
      const spDef = getZoneDef('sapporo');
      if (spDef && lazyGateZone(spDef, lazyRetryStillHere(goFast))) return;
      goFast();
      return;
    }
    const spDef = getZoneDef('sapporo');
    if (spDef && lazyGateZone(spDef, lazyRetryStillHere(() => triggerSapporoAirport()))) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => triggerSapporoAirport())); return; }
    const Sp = window.ShibuyaSapporo;
    if (!Sp || !Sp.FLIGHT_TICKET_LESSON) return;

    const prevMode = state.mode;
    state.prevMode = prevMode;
    state.mode = 'dialogue';
    hudLayer.classList.add('hidden');
    if (window.ShibuyaOkinawa && window.ShibuyaOkinawa.hideLabels) window.ShibuyaOkinawa.hideLabels();
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });

    let unlockedNow = false;
    const boardFlight = () => {
      state.mode = prevMode === 'dialogue' ? 'okinawa' : prevMode;
      hudLayer.classList.remove('hidden');
      if (window.ShibuyaOkinawa && window.ShibuyaOkinawa.refreshCompletionStates) {
        window.ShibuyaOkinawa.refreshCompletionStates(Study);
      }
      updateHudBars();
      runTrainTransition('to_sapporo_from_okinawa', () => enterZone('sapporo', { from: 'okinawa', useDoorFade: false }), takePendingRouteUnlockVfx);
    };

    window.KotobaUI.openKeigoModal(Sp.FLIGHT_TICKET_LESSON, () => {
      if (unlockedNow) {
        boardFlight();
        return;
      }
      state.mode = prevMode === 'dialogue' ? 'okinawa' : prevMode;
      hudLayer.classList.remove('hidden');
      if (state.mode === 'okinawa' && window.ShibuyaOkinawa && window.ShibuyaOkinawa.showLabels) {
        window.ShibuyaOkinawa.showLabels();
      }
      updateHudBars();
      showToast('공항 카운터 겨울 항공 수속 퀴즈를 맞히면 삿포로행 항공편이 열려요!', 3800);
    }, {
      continueLabel: '✈️ 삿포로 신치토세행 항공편 탑승하기',
      isStillValid: () => state.mode === 'dialogue', // cycle 629
      onQuizPass: () => {
        Sp.completeFlightUnlock(Study);
        unlockedNow = true;
        if (window.ShibuyaOkinawa && window.ShibuyaOkinawa.refreshCompletionStates) {
          window.ShibuyaOkinawa.refreshCompletionStates(Study);
        }
        queueRouteUnlockVfx('sapporo');
        showToast('삿포로 항공편 개통! 이제 삿포로↔오키나와·시부야 빠른 이동이 가능해요!', 4200);
      },
      onContinue: boardFlight
    });
  }

  function travelToSapporo() {
    const unlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('sapporo'));
    if (unlocked) {
      triggerSapporoAirport();
      return;
    }
    if (state.mode === 'okinawa') {
      const ap = window.ShibuyaOkinawa && window.ShibuyaOkinawa.SAPPORO_AIRPORT_POS;
      if (ap && Math.hypot(state.player.x - ap.x, state.player.z - ap.z) <= 14) {
        triggerSapporoAirport();
        return;
      }
      showToast('오키나와 나하 공항 카운터에서 삿포로행 비행기 표 사기 퀴즈를 통과하면 삿포로가 열려요!', 4200);
      return;
    }
    const okinawaUnlocked = !!(Study && Study.isZoneUnlocked && Study.isZoneUnlocked('okinawa'));
    if (okinawaUnlocked) {
      triggerOkinawaAirport();
      showToast('오키나와 나하 공항 카운터에서 삿포로행 비행기 표 사기 퀴즈를 완료하세요!', 4200);
      return;
    }
    showToast('먼저 오키나와를 해금한 뒤, 오키나와 나하 공항 카운터에서 삿포로행 비행기 표를 사세요!', 4200);
  }

  // Cycle 10: lazy-module gates. First intent loads the system, then re-enters.
  function lazyGate(name, globalName, retry) {
    if (window[globalName]) return false;
    if (window.KotobaLazy) {
      showToast('불러오는 중…');
      window.KotobaLazy.load(name).then(retry).catch(() => showToast('로딩에 실패했어요. 다시 시도해 주세요.'));
    }
    return true;
  }
  // Cycle 628: a lazy-load retry must revalidate the intent. The
  // module can take seconds on a slow connection; in that window the
  // player may walk away, change zone, open a dialogue, or die, and
  // the queued retry would still fire (remote train teleport, ticket
  // dialogue over the death modal). Capture mode+position at intent
  // time and only run the retry if the player is still there.
  function lazyRetryStillHere(retry) {
    const mode0 = state.mode, x0 = state.player.x, z0 = state.player.z;
    // Cycle 631: forward args -- withUI passes the loaded UI module
    // to its callback, and dropping it crashed the wrapped openers.
    return (...args) => {
      if (state.dead || state.mode === 'title') return;
      if (state.mode !== mode0) return;
      if (Math.hypot(state.player.x - x0, state.player.z - z0) > 14) {
        showToast('이동해서 취소됐어요. 다시 눌러 주세요.');
        return;
      }
      retry(...args);
    };
  }
  // Cycle 733: enterZone's own lazy retry was the one retry not
  // revalidated (628/631/645 guarded the callers that queue it, but
  // the zone module / rpg stage inside enterZone could still take
  // seconds). Walking away, entering another zone, or dying in
  // that window still teleported the player into the queued zone
  // (death modal left over the new zone, death context pointing
  // at the old one). Capture an intent token at the first call --
  // mode, position, and a generation that every newer enterZone
  // supersedes -- thread it through both loader stages without
  // recapturing, and revalidate on each retry re-entry.
  /*ZONE-INTENT-CORE-START*/
  function zoneIntentDecision(intent, now) {
    if (!intent) return 'proceed';
    if (now.dead || now.mode === 'title') return 'cancel';
    if (intent.seq !== now.seq) return 'cancel';
    if (now.mode !== intent.mode) return 'cancel';
    if (Math.hypot(now.x - intent.x, now.z - intent.z) > 14) return 'moved';
    return 'proceed';
  }
  /*ZONE-INTENT-CORE-END*/
  let zoneIntentSeq = 0;
  // Cycle 734: delivery-quiz auto-talk timers (250ms + 200ms) and
  // the plain map-entry auto-talk 200ms timer fired without
  // revalidating anything after the quiz timer's check. Leaving
  // the shop or opening the bag/phone in that window teleported
  // the player in the wrong coordinate system and opened a remote
  // dialogue with the interior NPC. Every enterShop supersedes
  // the previous entry's closures (duplicate quiz/auto-talk from
  // leave-and-reenter), and each timer revalidates at fire time.
  /*AUTO-TALK-CORE-START*/
  function autoTalkDecision(now) {
    return !now.dead && now.mode === 'interior'
      && now.shopId === now.expectedShopId
      && now.seq === now.expectedSeq && !now.modalOpen;
  }
  /*AUTO-TALK-CORE-END*/
  let shopEntrySeq = 0;
  function zoneIntentStale(intent, id) {
    const decision = zoneIntentDecision(intent, {
      dead: state.dead, mode: state.mode,
      x: state.player.x, z: state.player.z, seq: zoneIntentSeq
    });
    if (decision === 'moved') showToast('이동해서 취소됐어요. 다시 눌러 주세요.');
    if (decision !== 'proceed' && pendingSessionRestore
        && pendingSessionRestore.zone === id) {
      // A cancelled session-restore entry must not leave the old
      // position queued for the next manual entry to that zone.
      pendingSessionRestore = null;
    }
    return decision !== 'proceed';
  }
  function withUI(fn) {
    if (window.KotobaUI) { fn(window.KotobaUI); return; }
    if (window.KotobaLazy) window.KotobaLazy.load('study-ui').then(fn).catch(() => showToast('로딩에 실패했어요. 다시 시도해 주세요.'));
  }
  // Cycle 15 gates: rpg (rpg-data+quest) and pet are lazy. required=true
  // blocks entry on load failure (dungeon/outskirts capture KotobaRpgData
  // at module top level, so entering without it would crash); otherwise
  // the action proceeds degraded, as it did before the split.
  // Cycle 649: lazy retries for consumable HUD actions are
  // single-flight. The loader shares its pending promise, but each
  // tap queued its own .then(retry), so a double-tap during load
  // consumed two items (onigiri then, gauges full, a pet snack).
  // One shared key covers snack/potion/pet-feed: while the first
  // press is still loading its result is unseen, so a second
  // consumable press is the same intent, not a second serving.
  /*LAZY-ACTION-CORE-START*/
  function lazyActionDecision(pending, key) {
    if (!key) return 'queue';
    return pending.has(key) ? 'busy' : 'queue';
  }
  /*LAZY-ACTION-CORE-END*/
  const lazyActionPending = new Set();
  // Cycle 724: 649 single-flighted the lazy-load window, but once
  // loaded the HUD consumables (snack / potion / pet feed, all on
  // pointerdown) had no repeat guard: a double-tap, a second
  // finger landing on the same or a neighbouring button, or the
  // pet-menu feed tap's echo on the HUD behind it consumed a
  // second item before the first serving's toast/heal was read.
  // One shared 450ms window (the ghost-click window) across all
  // three, stamped only on an actual consumption so a failed
  // press (no item, full gauges) never blocks the next intent.
  /*HUD-CONSUMABLE-CORE-START*/
  function hudConsumableRepeatAllowed(lastAtMs, nowMs) {
    if (lastAtMs === null || lastAtMs === undefined) return true;
    return (Number(nowMs) || 0) - (Number(lastAtMs) || 0) >= 450;
  }
  /*HUD-CONSUMABLE-CORE-END*/
  let hudConsumableLastAt = null;
  function hudConsumableRepeatBlocked() {
    return !hudConsumableRepeatAllowed(
      hudConsumableLastAt, performance.now());
  }
  function stampHudConsumable() { // cycle 724
    hudConsumableLastAt = performance.now();
  }
  function claimLazyAction(key) {
    if (lazyActionDecision(lazyActionPending, key) === 'busy') return false;
    if (key) lazyActionPending.add(key);
    return true;
  }
  function ensureRpgThen(retry, required, key) {
    if (window.KotobaRpg && window.KotobaRpgData) return false;
    if (window.KotobaLazy) {
      showToast('불러오는 중…');
      if (!claimLazyAction(key)) return true;
      window.KotobaLazy.load('rpg').then(() => {
        if (key) lazyActionPending.delete(key);
        retry();
      }).catch(() => {
        if (key) lazyActionPending.delete(key);
        if (required) showToast('로딩에 실패했어요. 다시 시도해 주세요.');
        else retry();
      });
      return true;
    }
    if (required) { showToast('로딩에 실패했어요. 다시 시도해 주세요.'); return true; }
    return false;
  }
  function ensurePetThen(retry, key) {
    if (window.ShibuyaPet) { ensurePetInit(); return false; }
    if (window.KotobaLazy) {
      showToast('왕왕이를 불러오는 중…');
      if (!claimLazyAction(key)) return true;
      window.KotobaLazy.load('pet').then(() => {
        if (key) lazyActionPending.delete(key);
        ensurePetInit(); retry();
      }).catch(() => {
        if (key) lazyActionPending.delete(key);
        showToast('로딩에 실패했어요. 다시 시도해 주세요.');
      });
      return true;
    }
    return false;
  }

  // Phase 0: common zone transition helpers (driven by window.KotobaZones).
  function lazyGateZone(def, retry) {
    if (!def || !def.loader) return false;
    const ld = def.loader;
    if (ld.requiresRpg && ensureRpgThen(retry, !!ld.rpgRequired)) return true;
    if (ld.module && ld.global) {
      if (window.KotobaLazy && window.KotobaLazy.registerModule && (ld.src || ld.srcs)) {
        window.KotobaLazy.registerModule(ld.module, ld);
      }
      if (lazyGate(ld.module, ld.global, retry)) return true;
    }
    return false;
  }

  function applyZoneCamera(camPlan) {
    if (!camPlan || camPlan.keep || camPlan.mode === 'inherit' || camPlan.mode === 'firstPerson') return;
    if (camPlan.mode === 'interior') {
      state.interiorCam = {
        yaw: camPlan.yaw != null ? camPlan.yaw : 0,
        pitch: camPlan.pitch != null ? camPlan.pitch : 0.56,
        dist: camPlan.dist != null ? camPlan.dist : 14.5
      };
      if (camPlan.snap) {
        const ic = state.interiorCam;
        const tX = state.player.x * 0.65;
        const tZ = state.player.z * 0.65 - 0.6;
        camera.position.set(
          tX + Math.sin(ic.yaw) * Math.cos(ic.pitch) * ic.dist,
          1.35 + Math.sin(ic.pitch) * ic.dist,
          tZ + Math.cos(ic.yaw) * Math.cos(ic.pitch) * ic.dist
        );
        camera.lookAt(tX, 1.35, tZ);
      }
      if (window.ShibuyaInteriors && window.ShibuyaInteriors.updateWallCutaway) {
        window.ShibuyaInteriors.updateWallCutaway(camera.position);
      }
      return;
    }
    if (camPlan.yaw != null) state.cam.yaw = camPlan.yaw;
    if (camPlan.pitch != null) state.cam.pitch = camPlan.pitch;
    if (camPlan.dist != null) state.cam.dist = camPlan.dist;
    if (camPlan.snap) {
      const hDir = Math.cos(state.cam.pitch), vDir = Math.sin(state.cam.pitch);
      camera.position.set(
        state.player.x + Math.sin(state.cam.yaw) * hDir * state.cam.dist,
        Math.max(5.5, 1.8 + vDir * state.cam.dist),
        state.player.z + Math.cos(state.cam.yaw) * hDir * state.cam.dist
      );
    }
  }

  function applyZoneLighting(lgtPlan) {
    if (!lgtPlan) return;
    if (skyDome && lgtPlan.skyVisible !== null && lgtPlan.skyVisible !== undefined) {
      skyDome.visible = !!lgtPlan.skyVisible;
    }
    if (lgtPlan.mode === 'timeOfDay') {
      setTimeOfDay(currentTimeMode);
      if (lgtPlan.fog && state.mode !== 'world' && state.mode !== 'outskirts') {
        if (currentTimeMode === 'day' && lgtPlan.fog.color != null && currentWeather !== 'rain') {
          scene.background.setHex(lgtPlan.fog.color);
          scene.fog.color.setHex(lgtPlan.fog.color);
        }
        if (lgtPlan.fog.near != null) scene.fog.near = lgtPlan.fog.near;
        if (lgtPlan.fog.far != null) scene.fog.far = lgtPlan.fog.far;
      }
      return;
    }
    if (lgtPlan.mode === 'override') {
      if (lgtPlan.fog) {
        if (lgtPlan.fog.color != null) {
          scene.background.setHex(lgtPlan.fog.color);
          scene.fog.color.setHex(lgtPlan.fog.color);
        }
        if (lgtPlan.fog.near != null) scene.fog.near = lgtPlan.fog.near;
        if (lgtPlan.fog.far != null) scene.fog.far = lgtPlan.fog.far;
      }
      if (lgtPlan.lights) {
        const L = lgtPlan.lights;
        if (L.hemiIntensity != null) hemiLight.intensity = L.hemiIntensity;
        if (L.dirIntensity != null) dirLight.intensity = L.dirIntensity;
        if (L.rimIntensity != null) rimLight.intensity = L.rimIntensity;
        if (L.signWarm) {
          if (L.signWarm.color != null) signWarmLight.color.setHex(L.signWarm.color);
          if (L.signWarm.intensity != null) signWarmLight.intensity = L.signWarm.intensity;
          if (L.signWarm.distance != null) signWarmLight.distance = L.signWarm.distance;
        }
        if (L.signRose) {
          if (L.signRose.color != null) signRoseLight.color.setHex(L.signRose.color);
          if (L.signRose.intensity != null) signRoseLight.intensity = L.signRose.intensity;
          if (L.signRose.distance != null) signRoseLight.distance = L.signRose.distance;
        }
      }
      if (lgtPlan.forceNightTheme) document.body.classList.add('theme-night');
    }
  }

  // Cycle 571 (zone-transition audit): enterZone/applyZoneHud hid
  // the phone sheet on a zone change but left body.phone-open in
  // place, so #hud-layer stayed visibility:hidden in the new zone
  // with no sheet left to close -- HUD gone until the phone was
  // reopened and closed again. Voice from the sheet/dialogue also
  // kept playing, and celebrations queued behind the phone never
  // flushed. One shared close path now clears the class (always,
  // so a stale class self-heals), stops voice when a voiced layer
  // was open, and flushes queued celebrations after the door fade
  // (each flush re-checks for a newly opened modal and re-defers).
  /*ZONE-MODAL-CLOSE-CORE-START*/
  function zoneModalClosePlan(flags) {
    const f = flags || {};
    return {
      clearPhoneOpen: true,
      stopVoice: !!(f.phoneOpen || f.dialogueOpen),
      flushCelebrations: !!f.phoneOpen
    };
  }
  /*ZONE-MODAL-CLOSE-CORE-END*/
  function closeZoneModals() {
    const plan = zoneModalClosePlan({
      phoneOpen: !!(phoneModal && !phoneModal.classList.contains('hidden')),
      dialogueOpen: !!(dlgModal && !dlgModal.classList.contains('hidden'))
    });
    parryModal.classList.add('hidden');
    dlgModal.classList.add('hidden');
    ougiModal.classList.add('hidden');
    phoneModal.classList.add('hidden');
    if (plan.clearPhoneOpen) document.body.classList.remove('phone-open');
    if (plan.stopVoice && Sound.stopVoice) Sound.stopVoice();
    if (plan.flushCelebrations) setTimeout(flushAllQueuedVfx, 200);
  }

  function applyZoneHud(hudPlan) {
    if (!hudPlan) return;
    if (hudPlan.closeModals) closeZoneModals();
    if (hudPlan.showHud) hudLayer.classList.remove('hidden');
    minimapWrap.classList.toggle('hidden', !hudPlan.showMinimap);
    if (hudPlan.minimapLabel != null) {
      const mmLbl = document.getElementById('minimap-label');
      if (mmLbl) mmLbl.textContent = hudPlan.minimapLabel;
      const tip = `${hudPlan.minimapLabel} 전체 지도 열기`;
      minimapWrap.title = tip;
      minimapWrap.setAttribute('aria-label', tip);
    } else if (hudPlan.showMinimap) {
      minimapWrap.title = '시부야 전체 지도 & 61명 NPC GPS 열기';
      minimapWrap.setAttribute('aria-label', '시부야 전체 지도 & 61명 NPC GPS 열기');
    }
    joystickZone.classList.toggle('hidden', !hudPlan.showJoystick);
    bossHud.classList.toggle('hidden', !hudPlan.showBossHud);
    purgeHud.classList.toggle('hidden', !hudPlan.showPurgeHud);
    purgeCrosshair.classList.toggle('hidden', !hudPlan.showPurgeCrosshair);
    if (hudPlan.hideContextBtn) btnContext.classList.add('hidden');
    // Cycle 566: the GPS banner distance is only refreshed in the
    // Shibuya world update, but only interiors hid it on entry -- a
    // dungeon/village/road kept showing the stale world distance and
    // destination for the whole stay. Hide it outside the world; the
    // waypoint itself is kept and reappears fresh on return.
    if (gpsBanner && (hudPlan.hideGpsBanner || state.mode !== 'world')) {
      gpsBanner.classList.add('hidden');
      gpsBannerCache = '';
    }
    if (hudPlan.exitIcon) btnExitMode.innerHTML = ico(hudPlan.exitIcon);
    if (hudPlan.exitTitle) {
      btnExitMode.title = hudPlan.exitTitle;
      btnExitMode.setAttribute('aria-label', hudPlan.exitTitle);
    }
    btnExitMode.classList.toggle('hidden', !hudPlan.showExitBtn);
    if (hudPlan.attackJp != null) attackJp.textContent = hudPlan.attackJp;
    if (hudPlan.attackSub != null) attackSub.textContent = hudPlan.attackSub;
    if (hudPlan.questLabel != null) {
      zoneQuestLabel = hudPlan.questLabel;
      hudQuestText.textContent = hudPlan.questLabel;
    }
    // Cycle 566: refresh the pill on every zone entry, not only when
    // a label arrives with a tracked quest. Before, entering an
    // interior/dungeon (or a village with no tracked quest) left the
    // previous quest progress/distance sub-line under the new zone
    // label, and returning to the world kept it until the next tick.
    // updateQuestPill hides the sub-line outside pill modes and
    // restores the zone label / tracked quest inside them; a tracked
    // quest still outranks the static zone label (cycle 558).
    const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest
      ? window.KotobaRpg.getTrackedQuest() : null;
    updateQuestPill(tracked);
  }

  function enterZone(id, opts) {
    const def = getZoneDef(id);
    if (!def || !def.playable || !Zones) return false;
    const o = opts || {};
    // Cycle 733: first call captures the intent; a loader retry
    // carries it in opts and must still match before proceeding
    // (and before queueing the second loader stage).
    const zoneIntent = o._zoneIntent || {
      seq: ++zoneIntentSeq, mode: state.mode,
      x: state.player.x, z: state.player.z
    };
    if (o._zoneIntent && zoneIntentStale(zoneIntent, id)) return false;
    if (!o.skipLoader && lazyGateZone(def, () => enterZone(id, {
      ...o, _zoneIntent: { ...zoneIntent, delayed: true }
    }))) return false;
    if (o.onBeforeFade) o.onBeforeFade(def);

    const runTransition = () => {
      // Cycle 733: a delayed intent also revalidates after the
      // door-fade window, not only at loader-retry re-entry.
      if (zoneIntent.delayed && zoneIntentStale(zoneIntent, id)) return;
      const basePlan = Zones.resolveZoneTransition(id, {
        ...o,
        controlsCamDist: controlsSettings.camDist
      });
      if (!basePlan) return;

      clearCombatQuizState();
      if (o.onBeforeClear) o.onBeforeClear(def);

      for (const ct of basePlan.clearTargets) {
        if (o.skipClear && o.skipClear.includes(ct.zoneId)) continue;
        const sys = window[ct.global];
        const grp = getZoneGroup(ct.groupKey, false);
        if (sys && typeof sys[ct.method] === 'function' && grp) {
          sys[ct.method](grp);
        }
      }

      if (basePlan.hud.hideNpcLabels && window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
      if (basePlan.hud.hideChatBubbles && window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) {
        window.ShibuyaProps.hideChatBubbles();
      }
      if (!o.skipStandUp) standUpFromSeat();
      if (basePlan.hud.hideWorldMarkers) {
        Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
      }

      for (const hk of basePlan.hideGroupKeys) {
        const hGrp = getZoneGroup(hk, false);
        if (hGrp) hGrp.visible = false;
      }
      for (const gk of Object.keys(zoneGroups)) {
        if (gk !== basePlan.visibleGroupKey && zoneGroups[gk]) {
          zoneGroups[gk].visible = false;
        }
      }
      const activeGroup = getZoneGroup(basePlan.visibleGroupKey, def.group.create === 'lazy');
      if (activeGroup) activeGroup.visible = true;

      gauntlet.group.visible = !!basePlan.hud.showGauntlet;
      hero.root.visible = !!basePlan.hud.showHero;
      shibaPet.root.visible = !!basePlan.hud.showPet;

      if (basePlan.hud.closeModals) closeZoneModals();

      let built = null;
      if (o.build) {
        built = o.build(activeGroup, def);
      } else if (def.loader && def.loader.global) {
        const sys = window[def.loader.global];
        if (sys && typeof sys.enter === 'function') {
          const res = sys.enter(activeGroup, fxLayer, { ...o, zoneId: def.id });
          built = res ? {
            built: res,
            spawnPos: res.spawnPos || null,
            spawnYaw: res.spawnYaw,
            overrides: res.overrides || null
          } : null;
        }
      }
      const runtimeOverrides = (built && built.overrides) ? built.overrides : null;
      const plan = runtimeOverrides
        ? Zones.resolveZoneTransition(id, {
            ...o,
            ...runtimeOverrides,
            controlsCamDist: controlsSettings.camDist
          })
        : basePlan;

      state.mode = def.id;
      state.zoneId = def.id;
      state.mpZone = plan.mpZone;
      if (Study && Study.closeShopSession) Study.closeShopSession();
      if (def.id !== 'interior') state.activeShop = null;
      else if (o.shop) state.activeShop = o.shop;
      state.nearestInteract = null;
      if (Study && def.playable && def.id !== 'world') {
        // Cycle 337: walking entry (roads / ferry boat) is always open
        // and must not grant the ticket-quest unlock — that unlock is
        // for fast travel (train/flight) only. Visited is still kept.
        // Cycle 731: enterZone used to grant the unlock for every
        // non-walk entry, so return portals, the HUD exit button,
        // dungeon returns and session restore all unlocked fast
        // travel without the ticket quiz (walk to Kyoto, refresh,
        // done). The ticket quest itself grants the unlock in
        // complete*Unlock on quiz pass, so entry never grants it;
        // town progress only mirrors an existing unlock.
        if (Study.updateTownProgress && def.townId && def.townId !== 'shibuya') {
          const zoneUnlocked = !!(Study.isZoneUnlocked
            && Study.isZoneUnlocked(def.id));
          Study.updateTownProgress(def.townId, zoneUnlocked
            ? { unlocked: true, visited: true }
            : { visited: true });
        }
      }

      if (!o.skipDefaultSpawn) {
        const spawnPos = (built && built.spawnPos) || o.spawnPos || def.spawn;
        if (spawnPos) {
          let sx = spawnPos.x;
          let sz = spawnPos.z;
          if (def.spawn.resolveCollision && useOsmWorld && window.ShibuyaMap && !o.spawnPos && !(built && built.spawnPos)) {
            const safe = window.ShibuyaMap.resolveCollision(sx, sz, 1.5);
            sx = safe.x;
            sz = safe.z;
          } else if (def.id === 'world' && !useOsmWorld && def.spawn.fallbackX != null && !o.spawnPos && !(built && built.spawnPos)) {
            sx = def.spawn.fallbackX;
            sz = def.spawn.fallbackZ;
          }
          state.player.x = sx;
          state.player.z = sz;
          const syaw = (built && built.spawnYaw != null) ? built.spawnYaw
            : (o.spawnYaw != null ? o.spawnYaw : def.spawn.yaw);
          if (syaw != null) state.player.yaw = syaw;
        }
        if (o.consumeRestore) o.consumeRestore();
        else if (def.sessionPersist && def.id !== 'world') consumeSessionRestore(def.id);

        if (def.spawn.petOffset && (built || o.syncMeshPos)) {
          petPos.x = state.player.x + def.spawn.petOffset.x;
          petPos.z = state.player.z + def.spawn.petOffset.z;
          petPos.yaw = state.player.yaw;
          hero.root.position.set(state.player.x, 0, state.player.z);
          hero.root.rotation.y = state.player.yaw;
          shibaPet.root.position.set(petPos.x, petPos.y || 0, petPos.z);
          shibaPet.root.rotation.y = petPos.yaw;
        }
      }

      // Cycle 337: directional spawns (e.g. entering a walking road
      // from the village side, facing south/east) used the zone's
      // fixed camera yaw 0, putting the camera in front of the player
      // looking at the empty boundary end — the road looked empty.
      // Orbit zones with a build spawnYaw put the camera behind the
      // player (spawnYaw + PI) unless the caller pinned a camera yaw.
      let camPlan = plan.camera;
      const explicitCamYaw = !!(o.camera && o.camera.yaw !== undefined);
      if (!explicitCamYaw && camPlan && camPlan.mode === 'orbit'
        && built && built.spawnYaw != null) {
        camPlan = { ...camPlan, yaw: built.spawnYaw + Math.PI };
      }
      applyZoneCamera(camPlan);
      applyZoneLighting(plan.lighting);
      applyZoneHud(plan.hud);

      if (!o.skipRenderDock && def.id !== 'interior') renderKotobaDock();
      if (o.onAfterHud) o.onAfterHud(built, plan);
      updateHudBars();

      if (plan.toast && plan.toast.text) {
        showToast(plan.toast.text, plan.toast.duration);
      }
      if (o.onAfterEnter) o.onAfterEnter(built, plan);
    };

    const useFade = o.useDoorFade !== undefined ? !!o.useDoorFade : !!def.hud.useDoorFade;
    if (useFade) runDoorFade(runTransition);
    else runTransition();
    return true;
  }

  function enterShop(shop, autoTalkNpc) {
    if (!shop) return;
    const entrySeq = ++shopEntrySeq; // cycle 734: supersede stale closures
    // Cycle 18: owner greeting swaps with time of day / weather.
    const buildGreet = () => (currentWeather === 'rain'
      ? 'いらっしゃいませ。雨の中、ありがとうございます！ (비 오는데 와주셔서 감사해요)'
      : currentWeather === 'snow'
        ? 'いらっしゃいませ。雪の中、ありがとうございます！ (눈 오는데 와주셔서 감사해요)'
      : currentTimeMode === 'night'
        ? 'いらっしゃいませ。夜も営業中です！ (밤에도 영업 중이에요)'
        : currentTimeMode === 'sunset'
          ? 'いらっしゃいませ。夕方はゆっくりどうぞ。 (저녁엔 천천히 쉬세요)'
          : 'いらっしゃいませ！ (어서 오세요)');

    enterZone('interior', {
      shop,
      shopId: shop.id,
      onBeforeFade: () => {
        if (Sound.shopBell) Sound.shopBell();
        else Sound.ui();
      },
      build: (grp) => {
        const built = window.ShibuyaInteriors.buildInterior(
          grp, fxLayer, shop, (Study && Study.db && Study.db.npcs) || [], Study
        );
        return {
          built,
          spawnPos: built.spawnPos,
          spawnYaw: Math.PI,
          overrides: {
            questLabel: `${shop.nameKo} 실내 (드래그로 360° 시점 회전)`,
            toast: `${shop.nameKo}에 입장했습니다! ${buildGreet()}`,
            toastDuration: 4600
          }
        };
      },
      consumeRestore: () => consumeSessionRestore('interior'),
      onAfterEnter: (res) => {
        const built = res && res.built;
        let deferAutoTalk = false;
        // Cycle 734: fire-time revalidation for auto-talk timers.
        const autoTalkStillValid = () => autoTalkDecision({
          dead: state.dead, mode: state.mode,
          shopId: state.activeShop && state.activeShop.id,
          expectedShopId: shop.id,
          seq: shopEntrySeq, expectedSeq: entrySeq,
          modalOpen: !!document.querySelector(
            'dialog[open], .overlay-modal:not(.hidden),'
            + ' .phone-overlay:not(.hidden), .dialogue-overlay:not(.hidden)')
        });
        // RPG Quest Hooks: Find-NPC clue visits, Deliveries, and Shop RPG Services!
        if (window.KotobaRpg) {
          const foundQ = window.KotobaRpg.recordShopVisit(shop.id);
          if (foundQ) {
            spawnQuestProgressVfx(questProgressVfxPlan('clue'));
            showToast(`단서 발견! [${foundQ.title}] 목표 달성 — ${foundQ.giverName || '의뢰인'}에게 가서 보고하세요!`);
          }
          const pendingDel = window.KotobaRpg.getPendingDeliveryForShop(shop.id);
          if (pendingDel) {
            // Cycle 595: the delivery quiz and the map "go to NPC"
            // auto-talk both owned the encounter dialog -- auto-talk
            // opened at +200ms, the quiz overwrote it at +420ms and
            // dropped the dialogue close callback, leaving mode=
            // 'dialogue' with HUD hidden (soft-lock until reload).
            // Run the quiz first, defer auto-talk until it settles
            // or is aborted, revalidate place/quest when the timer
            // fires, and wait out any dialog the player opened in
            // the meantime instead of overwriting it.
            const startAutoTalk = () => {
              if (autoTalkStillValid()) setTimeout(maybeAutoTalk, 250);
            };
            const openDeliveryQuiz = (attempt) => {
              if (entrySeq !== shopEntrySeq) return; // cycle 734
              if (state.mode !== 'interior' || !state.activeShop || state.activeShop.id !== shop.id) return;
              const still = window.KotobaRpg.getPendingDeliveryForShop(shop.id);
              if (!still || still.id !== pendingDel.id) { startAutoTalk(); return; }
              const dlg = document.getElementById('encounter-dialog');
              if (dlg && dlg.open && attempt < 40) {
                setTimeout(() => openDeliveryQuiz(attempt + 1), 600);
                return;
              }
              withUI((ui) => ui.openDungeonQuizModal({
                title: `배달 완료: ${pendingDel.title}`,
                icon: 'gift',
                count: 1,
                // Cycle 604: lazy UI load may finish after leaving.
                isStillValid: () => state.mode === 'interior' && state.activeShop
                  && state.activeShop.id === shop.id
                  && (window.KotobaRpg.getPendingDeliveryForShop(shop.id) || {}).id === pendingDel.id,
                customQuestion: pendingDel.deliveryQuiz ? {
                  category: '실전 배달 경어',
                  prompt: pendingDel.deliveryQuiz.prompt,
                  options: pendingDel.deliveryQuiz.options,
                  answerIndex: pendingDel.deliveryQuiz.answerIndex,
                  explanation: '정중한 일본어 인사로 무사히 배달을 마쳤습니다!',
                  // Cycle 58: record the tested expression. Options may
                  // carry a Korean gloss, so the signal is assisted.
                  srsWord: {
                    word: String(pendingDel.deliveryQuiz.options[pendingDel.deliveryQuiz.answerIndex] || '')
                      .split('(')[0].trim(),
                    reading: '',
                    meaning: pendingDel.deliveryQuiz.prompt,
                    source: '배달 경어',
                    cardType: 'keigo'
                  },
                  signalExposure: 'assisted'
                } : null,
                onSuccess: () => {
                  const delFails = window.KotobaRpg.deliveryQuizFailCount
                    ? window.KotobaRpg.deliveryQuizFailCount(pendingDel.id) : 0; // cycle 663
                  if (window.KotobaRpg.markDelivered(pendingDel.id)) {
                    spawnQuestProgressVfx(questProgressVfxPlan('delivery'));
                    showToast(`배달 성공! [${pendingDel.title}] — ${pendingDel.giverName || '의뢰인'}에게 돌아가 보고하세요!${delFails > 0 ? ' (재도전 성공이라 완료 보상은 감쇠돼요.)' : ''}`);
                  }
                  startAutoTalk();
                },
                onFail: () => {
                  if (window.KotobaRpg.noteDeliveryQuizFail) {
                    window.KotobaRpg.noteDeliveryQuizFail(pendingDel.id); // cycle 663
                  }
                  showToast('아쉬워요. 가게를 나갔다 다시 들어오면 배달 퀴즈를 다시 풀 수 있어요! (재도전 성공 보상은 감쇠돼요)');
                  startAutoTalk();
                },
                onClose: () => {
                  showToast('배달 퀴즈를 닫았어요. 가게를 나갔다 다시 들어오면 다시 풀 수 있어요!');
                  startAutoTalk();
                }
              }));
            };
            setTimeout(() => openDeliveryQuiz(0), 420);
            deferAutoTalk = true;
          } else if (shop.id === 'shop_ramen' || shop.id === 'shop_pharmacy' || shop.id === 'shop_dojo'
            || shop.id === 'shop_109' || shop.id === 'shop_seibu') {
            const svcHint = shop.id === 'shop_ramen'
              ? '실내 파란 링(라멘 주문)에 다가가면 一蘭 라멘 버프를 주문할 수 있어요!'
              : shop.id === 'shop_pharmacy'
                ? '실내 파란 링(아이템 상점)에 다가가면 회복약 구매·재료 판매·제작을 할 수 있어요!'
                : shop.id === 'shop_dojo'
                  ? '실내 파란 링(무기 가게·대장간)에 다가가면 카타나 제련과 무기 스킨을 구매할 수 있어요!'
                  : '실내 파란 링(옷가게 상점)에 다가가면 의상과 코스튬을 구매할 수 있어요!';
            setTimeout(() => showToast(svcHint), 1200);
          }
        }

        const maybeAutoTalk = () => {
        if (!autoTalkStillValid()) return; // cycle 734
        if (autoTalkNpc && built && Array.isArray(built.npcs)) {
          const target = built.npcs.find((n) => n.id === autoTalkNpc.id);
          if (target) {
            state.player.x = Math.max(-7.0, Math.min(7.0, target.x));
            state.player.z = Math.min(5.0, target.z + 2.1);
            // Cycle 17: furniture colliders — if the landing spot is
            // inside a counter/table box, step toward the exit until
            // clear so the player is never wedged after the dialogue.
            if (window.ShibuyaInteriors && window.ShibuyaInteriors.isInteriorBlocked) {
              let guard = 0;
              while (window.ShibuyaInteriors.isInteriorBlocked(state.player.x, state.player.z)
                && state.player.z < 5.4 && guard++ < 40) {
                state.player.z += 0.1;
              }
            }
            state.player.yaw = Math.atan2(target.x - state.player.x, target.z - state.player.z);
            hero.root.position.set(state.player.x, 0, state.player.z);
            hero.root.rotation.y = state.player.yaw;
            setTimeout(() => { if (autoTalkStillValid()) interactWithNpc(target); }, 200);
          }
        }
        };
        if (!deferAutoTalk) maybeAutoTalk();
      }
    });
  }

  // Cycle 456 (user feedback): village shops enter a real interior
  // (owner + guests inside) instead of only opening a street modal.
  // The return zone/position is captured here so exitShop can put
  // the player back in front of the village counter.
  function enterVillageShop(shopCfg, returnZone) {
    if (!shopCfg || !shopCfg.id) return false;
    const cats = Study && Study.getShopCategories ? Study.getShopCategories(shopCfg.id) : [];
    const category = cats[0] || 'items';
    const shop = {
      ...shopCfg,
      category,
      theme: shopCfg.theme || (category === 'ramen' ? 'cafe' : 'shop'),
      accentHex: shopCfg.accentHex || (category === 'clothing' ? '#ff8fab' : category === 'ramen' ? '#e76f51' : '#2a9d8f'),
      village: true
    };
    state.shopReturn = {
      zone: returnZone || state.mode,
      x: state.player.x, z: state.player.z, yaw: state.player.yaw
    };
    enterShop(shop);
    return true;
  }

  // Cycle 645: village shop counters live in lazy zone modules. They
  // used to load study-ui themselves and then enter unconditionally,
  // so walking away, changing zone, or dying during the load still
  // teleported the player into the shop (and a load failure was
  // silent). Route every village counter through the same intent
  // revalidation + failure toast as the other lazy UI openers.
  function enterVillageShopWhenReady(shopCfg, returnZone) {
    if (!shopCfg || !shopCfg.id || state.dead || state.mode === 'title') return false;
    if (window.KotobaUI && window.KotobaUI.openShopDisplayModal) {
      return enterVillageShop(shopCfg, returnZone);
    }
    if (!window.KotobaLazy) {
      showToast('로딩에 실패했어요. 다시 시도해 주세요.');
      return false;
    }
    withUI(lazyRetryStillHere(() => enterVillageShop(shopCfg, returnZone)));
    return true;
  }

  function exitShop() {
    if (state.mode !== 'interior') { returnToWorld(); return; }
    // Cycle 17 (P0): never carry the seated state out to the street
    // (exit label / exit button bypass the context-button stand_up).
    standUpFromSeat();
    const shop = state.activeShop;
    const ret = state.shopReturn;
    state.shopReturn = null;
    if (ret && ret.zone && ret.zone !== 'world') {
      enterZone(ret.zone, {
        useDoorFade: true,
        walkEntry: true,
        skipDefaultSpawn: true,
        skipStandUp: true,
        onBeforeFade: () => {
          if (Sound.shopBell) Sound.shopBell();
          else Sound.ui();
        },
        onAfterHud: () => {
          state.player.x = ret.x;
          state.player.z = ret.z;
          state.player.yaw = ret.yaw;
          petPos.x = ret.x + 1.1;
          petPos.z = ret.z + 0.6;
          hero.root.position.set(ret.x, 0, ret.z);
          hero.root.rotation.y = ret.yaw;
          if (shibaPet) shibaPet.root.position.set(petPos.x, petPos.y || 0, petPos.z);
        }
      });
      return;
    }
    enterZone('world', {
      useDoorFade: true,
      keepCamera: true,
      skipTimeOfDay: true,
      skipModalClose: true,
      skipRenderDock: true,
      skipDefaultSpawn: true,
      skipStandUp: true,
      skipClear: ['outskirts', 'dungeon'],
      questLabel: null,
      onBeforeFade: () => {
        if (Sound.shopBell) Sound.shopBell();
        else Sound.ui();
      },
      onAfterHud: () => {
        if (shop) {
          const outX = shop.doorX + Math.sin(shop.yaw) * 1.4;
          const outZ = shop.doorZ + Math.cos(shop.yaw) * 1.4;
          const safe = resolveWorldCollision(outX, outZ);
          state.player.x = safe.x;
          state.player.z = safe.z;
          state.player.yaw = shop.yaw;
          petPos.x = safe.x + 1.1;
          petPos.z = safe.z + 0.6;
          hero.root.position.set(safe.x, 0, safe.z);
          shibaPet.root.position.set(petPos.x, petPos.y || 0, petPos.z);

          // Snap bird's-eye camera directly above the shop exit
          const hDir = Math.cos(state.cam.pitch), vDir = Math.sin(state.cam.pitch);
          camera.position.set(
            safe.x + Math.sin(state.cam.yaw) * hDir * state.cam.dist,
            Math.max(5.5, 1.8 + vDir * state.cam.dist),
            safe.z + Math.cos(state.cam.yaw) * hDir * state.cam.dist
          );
        }
        updateNpcProgressHud();
      }
    });
  }

  const ELEVATOR_FLOORS = [1, 5, 10, 15, 20];
  const FUSHIMI_ELEVATOR_FLOORS = [1, 5, 10, 15];
  const DOTONBORI_ELEVATOR_FLOORS = [1, 5, 10, 15];
  const OKINAWA_ELEVATOR_FLOORS = [1, 4, 8, 12];
  const SAPPORO_ELEVATOR_FLOORS = [1, 5, 10, 15];
  const SUMIDA_ELEVATOR_FLOORS = [1, 5, 10];
  const MEIJI_ELEVATOR_FLOORS = [1, 5, 10];
  function elevatorFloorsForDungeon(dungeonId) {
    if (window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef) {
      const d = window.ShibuyaDungeon.getDungeonDef(dungeonId);
      if (d && Array.isArray(d.elevatorFloors) && d.elevatorFloors.length) return d.elevatorFloors;
    }
    if (dungeonId === 'fushimi') return FUSHIMI_ELEVATOR_FLOORS;
    if (dungeonId === 'dotonbori') return DOTONBORI_ELEVATOR_FLOORS;
    if (dungeonId === 'okinawa') return OKINAWA_ELEVATOR_FLOORS;
    if (dungeonId === 'sapporo') return SAPPORO_ELEVATOR_FLOORS;
    if (dungeonId === 'sumida') return SUMIDA_ELEVATOR_FLOORS;
    if (dungeonId === 'meiji') return MEIJI_ELEVATOR_FLOORS;
    return ELEVATOR_FLOORS;
  }
  // Cycle 298 / 311: pure elevator floor-choice plan shared by dungeon entrances
  // and in-dungeon elevator consoles. When no elevator floor beyond 1F is
  // unlocked, entrance entry skips the prompt and enters 1F directly.
  function elevatorChoicePlan(unlockedElevators, opts) {
    const allowedFloors = (opts && Array.isArray(opts.elevatorFloors) && opts.elevatorFloors.length)
      ? opts.elevatorFloors
      : (opts && opts.dungeonId ? elevatorFloorsForDungeon(opts.dungeonId) : ELEVATOR_FLOORS);
    const raw = Array.isArray(unlockedElevators) ? unlockedElevators : [1];
    const unlockedSet = new Set([1]);
    for (const v of raw) {
      const n = Math.floor(Number(v));
      if (allowedFloors.includes(n)) unlockedSet.add(n);
    }
    const fromInside = Boolean(opts && opts.fromInside);
    const currentFloor = fromInside ? Math.floor(Number(opts && opts.currentFloor) || 1) : null;
    const hasUnlockedElevator = allowedFloors.some((f) => f > 1 && unlockedSet.has(f));
    const floors = allowedFloors.map((f) => ({
      floor: f,
      unlocked: unlockedSet.has(f),
      isCurrent: fromInside && currentFloor === f,
      viaElevator: f > 1
    }));
    return {
      shouldPromptOnEntrance: hasUnlockedElevator,
      hasUnlockedElevator,
      canReturnToSurface: fromInside,
      currentFloor,
      floors
    };
  }

  function returnFromDungeon(opts) {
    const o = opts || {};
    const dungeonId = o.dungeonId || state.dungeonId || 'shibuya';
    if (dungeonId === 'fushimi') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('fushimi') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '교토 후시미 도리이 터널 앞(던전 입구)으로 돌아왔습니다.';
      enterZone('kyoto', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    if (dungeonId === 'dotonbori') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('dotonbori') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '오사카 도톤보리 운하 다리 앞(던전 입구)으로 돌아왔습니다.';
      enterZone('osaka', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    if (dungeonId === 'okinawa') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('okinawa') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '오키나와 에메랄드 해변(산호 동굴 입구)으로 돌아왔습니다.';
      enterZone('okinawa', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    if (dungeonId === 'sapporo') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('sapporo') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '삿포로 동쪽 설원 광장(빙설 지하 회랑 입구)으로 돌아왔습니다.';
      enterZone('sapporo', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    if (dungeonId === 'sumida') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('sumida') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '아사쿠사 스미다강 강변(지하 수로 입구)으로 돌아왔습니다.';
      enterZone('asakusa', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    if (dungeonId === 'meiji') {
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef('meiji') : null;
      const defaultToast = (dDef && dDef.entrance && dDef.entrance.returnToast)
        || '하라주쿠 메이지신궁 숲(지하전 입구)으로 돌아왔습니다.';
      enterZone('harajuku', { from: 'dungeon', toast: o.toast || defaultToast });
      return;
    }
    enterOutskirts(o.toast ? { from: 'dungeon', toast: o.toast } : { from: 'dungeon' });
  }

  function openDungeonElevatorModal(opts) {
    const fromInside = Boolean(opts && opts.fromInside);
    const dungeonId = (opts && opts.dungeonId) || (fromInside ? state.dungeonId : 'shibuya') || 'shibuya';
    const currentFloor = fromInside ? (Number(opts && opts.currentFloor) || state.dungeonFloor || 1) : null;
    if (ensureRpgThen(lazyRetryStillHere(() => openDungeonElevatorModal(opts)), true)) return;
    if (dungeonId !== 'shibuya' && !window.ShibuyaDungeon) {
      const dZone = getZoneDef('dungeon');
      if (dZone && lazyGateZone(dZone, lazyRetryStillHere(() => openDungeonElevatorModal(opts)))) return;
    }
    const dialog = document.getElementById('elevator-dialog');
    const body = document.getElementById('elevator-dialog-body');
    if (!dialog || !body) {
      enterDungeon(1, { dungeonId });
      return;
    }
    const titleEl = dialog.querySelector('h2, .dialog-title, header strong, header span');
    if (titleEl) {
      titleEl.textContent = dungeonId === 'fushimi'
        ? '후시미 지하 회랑 엘리베이터'
        : (dungeonId === 'dotonbori'
          ? '도톤보리 지하 상가 엘리베이터'
          : (dungeonId === 'okinawa'
            ? '산호 동굴 엘리베이터'
            : (dungeonId === 'sapporo' ? '빙설 지하 회랑 엘리베이터' : (dungeonId === 'sumida' ? '스미다강 지하 수로 엘리베이터' : (dungeonId === 'meiji' ? '메이지 숲 지하전 엘리베이터' : '지하 미궁 엘리베이터')))));
    }
    const unlocked = window.KotobaRpg && window.KotobaRpg.getDungeonProgress
      ? window.KotobaRpg.getDungeonProgress(dungeonId).unlockedElevators
      : (window.KotobaRpg && window.KotobaRpg.state ? window.KotobaRpg.state.unlockedElevators : [1]);
    const elevFloors = elevatorFloorsForDungeon(dungeonId);
    const plan = elevatorChoicePlan(unlocked, { fromInside, currentFloor, elevatorFloors: elevFloors, dungeonId });
    const esc = (s) => (Study && Study.escapeHtml ? Study.escapeHtml(s) : String(s == null ? '' : s));
    const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
      ? window.ShibuyaDungeon.getDungeonDef(dungeonId) : null;
    const getBiome = (f) => (window.ShibuyaDungeon && window.ShibuyaDungeon.getBiomeForFloor
      ? window.ShibuyaDungeon.getBiomeForFloor(f, dungeonId)
      : (window.KotobaRpgData && window.KotobaRpgData.getBiomeForFloor
        ? window.KotobaRpgData.getBiomeForFloor(f) : { nameKo: '' }));
    const note = fromInside
      ? `현재 ${plan.currentFloor}층 · 해금한 층이나 지상 입구로 이동할 수 있어요.`
      : '이동할 층을 선택하세요. 해금한 엘리베이터 층으로 바로 내려갈 수 있어요.';
    const rows = plan.floors.map((item) => {
      const b = getBiome(item.floor);
      const isBoss = dDef && dDef.bossFloors
        ? !!dDef.bossFloors[item.floor]
        : (dungeonId === 'okinawa'
          ? item.floor === 12
          : ((dungeonId === 'fushimi' || dungeonId === 'dotonbori' || dungeonId === 'sapporo') ? item.floor === 15 : ((dungeonId === 'sumida' || dungeonId === 'meiji') ? item.floor === 10 : (item.floor === 10 || item.floor === 20))));
      const tag = item.isCurrent ? '현재 층'
        : !item.unlocked ? '잠김'
        : item.floor === 1 ? '입구'
        : isBoss ? '보스층' : '엘리베이터 이동';
      const disabled = !item.unlocked || item.isCurrent;
      return `<button type="button" class="elevator-floor-btn${item.isCurrent ? ' current' : ''}" data-floor="${item.floor}"${disabled ? ' disabled' : ''}${item.isCurrent ? ' aria-current="true"' : ''}>`
        + `<span class="elevator-floor-main"><span class="elevator-floor-num">${item.floor}F</span><span class="elevator-floor-biome">${esc(b.nameKo || '')}</span></span>`
        + `<span class="elevator-floor-tag">${esc(tag)}</span>`
        + '</button>';
    }).join('');
    const surfaceLabel = dungeonId === 'fushimi'
      ? '후시미 입구로 올라가기'
      : (dungeonId === 'dotonbori'
        ? '도톤보리 입구로 올라가기'
        : (dungeonId === 'okinawa'
          ? '산호 동굴 입구로 올라가기'
          : (dungeonId === 'sapporo' ? '빙설 회랑 입구로 올라가기' : (dungeonId === 'sumida' ? '스미다 수로 입구로 올라가기' : (dungeonId === 'meiji' ? '메이지 지하전 입구로 올라가기' : '지상 입구로 올라가기')))));
    const surfaceBtn = plan.canReturnToSurface
      ? `<button type="button" class="btn-primary-sm elevator-surface-btn" data-action="surface">${ico('door')} ${surfaceLabel}</button>`
      : '';
    body.innerHTML = `<p class="elevator-dialog-note">${esc(note)}</p><div class="elevator-floor-list">${rows}</div>${surfaceBtn}`;
    // Cycle 722: the context button opens this modal on
    // pointerdown, so the opening tap's click could land on a
    // floor/surface button rendered under the finger and travel
    // to an unchosen floor (boss floor included) — the residual
    // pointerdown-opened surface after shop 685 / quest 705 /
    // vending 711 / story 713. Same 450ms + own-pointerdown arm
    // as choiceClickAllowed (677); keyboard clicks pass on time.
    const elevatorRenderedAt = performance.now();
    const bindElevatorGhostGuard = (btn) => {
      let armed = false;
      btn.addEventListener('pointerdown', () => {
        armed = choiceClickAllowed(elevatorRenderedAt, performance.now(), 1, true);
      });
      return (e) => choiceClickAllowed(elevatorRenderedAt, performance.now(),
        e ? e.detail : 0, armed);
    };
    body.querySelectorAll('.elevator-floor-btn').forEach((btn) => {
      const ghostGuard = bindElevatorGhostGuard(btn);
      btn.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 722
        const f = Number(btn.dataset.floor) || 1;
        const entry = plan.floors.find((x) => x.floor === f);
        if (!entry || !entry.unlocked || entry.isCurrent) return;
        Sound.ui();
        if (dialog.open) dialog.close();
        enterDungeon(f, { dungeonId, viaElevator: !!entry.viaElevator });
      });
    });
    const surf = body.querySelector('.elevator-surface-btn');
    if (surf) {
      const ghostGuard = bindElevatorGhostGuard(surf);
      surf.addEventListener('click', (e) => {
        if (!ghostGuard(e)) return; // cycle 722
        Sound.ui();
        if (dialog.open) dialog.close();
        if (dungeonId === 'shibuya') enterOutskirts({ from: 'dungeon' });
        else returnFromDungeon({ dungeonId });
      });
    }
    if (!dialog.open) dialog.showModal();
    body.scrollTop = 0; // cycle 719: new surface, top
  }

  function enterOutskirts(opts) {
    // Cycle 298: preserve from:'dungeon' across lazy loads and infer it when
    // exiting dungeon mode so returning to the surface lands at the dungeon entrance.
    const from = (opts && opts.from) || (state.mode === 'dungeon' ? 'dungeon' : 'shibuya');
    const customToast = opts && opts.toast;
    const nextOpts = customToast ? { from, toast: customToast } : { from };
    enterZone('outskirts', {
      onBeforeFade: () => {
        advanceOnboarding('zone'); // leaving for Yoyogi ends the script quietly
      },
      build: (grp) => {
        const built = window.ShibuyaOutskirts.enter(grp, fxLayer, nextOpts);
        return {
          built,
          spawnPos: built.spawnPos,
          spawnYaw: built.spawnYaw != null ? built.spawnYaw : Math.PI
        };
      },
      consumeRestore: () => consumeSessionRestore('outskirts'),
      toast: customToast || (from === 'dungeon'
        ? '지상 던전 입구 앞(요요기 공원 숲길)으로 돌아왔습니다.'
        : from === 'harajuku'
          ? '하라주쿠에서 요요기 공원 숲길로 돌아왔습니다.'
          : from === 'road_asakusa'
            ? '아사쿠사 강변길에서 요요기 공원 숲길로 돌아왔습니다.'
            : from === 'road_kaido'
              ? '옛 가도에서 요요기 공원 숲길로 돌아왔습니다.'
              : '요요기 공원 숲길에 도착했습니다! 약초·버섯을 채집하고 북쪽 던전으로 향하세요.')
    });
  }

  function enterDungeon(floorNum, opts) {
    const dungeonId = (opts && opts.dungeonId) || 'shibuya';
    const maxFl = (dungeonId === 'sumida' || dungeonId === 'meiji') ? 10 : (dungeonId === 'okinawa' ? 12 : ((dungeonId === 'fushimi' || dungeonId === 'dotonbori' || dungeonId === 'sapporo') ? 15 : 20));
    const f = Math.max(1, Math.min(maxFl, Number(floorNum) || 1));
    const nextOpts = { dungeonId, viaElevator: !!(opts && opts.viaElevator), viaStairsUp: !!(opts && opts.viaStairsUp) };
    const fromDungeon = state.mode === 'dungeon' && state.dungeonId === dungeonId;
    enterZone('dungeon', {
      dungeonId,
      dungeonFloor: f,
      build: (grp) => {
        const info = window.ShibuyaDungeon.enterFloor(grp, fxLayer, f, nextOpts);
        state.dungeonId = info.dungeonId || dungeonId;
        state.dungeonFloor = info.floor || f;
        state.dungeonBossFloor = !!info.isBossFloor;
        state.dungeonBossPos = null;
        const dTheme = info.theme || info.biome;
        const dTitle = info.dungeonNameKo || '지하 미궁';
        const exitTitle = (info.dungeonDef && info.dungeonDef.entrance && info.dungeonDef.entrance.exitTitle)
          || '지상 던전 입구로 귀환';
        return {
          info,
          spawnPos: info.spawnPos,
          spawnYaw: Math.PI,
          overrides: {
            dungeonId: state.dungeonId,
            dungeonFloor: state.dungeonFloor,
            bossFloor: !!info.isBossFloor,
            showBossHud: !!info.isBossFloor,
            // Cycle 732: HUD exit only on floor 1; deep-floor return
            // is the elevator surface button or a return charm (424).
            showExitBtn: (info.floor || f) <= 1,
            exitTitle,
            lighting: {
              fogColor: dTheme.fog != null ? dTheme.fog : info.biome.fogColor,
              signWarmColor: dTheme.accent != null ? dTheme.accent : info.biome.accentColor
            },
            questLabel: info.objective || `${dTitle} ${info.floor}F · ${info.biome.nameJa} (${info.biome.nameKo})`,
            toast: info.floorEvent === 'storm'
              ? `언령 폭풍! 이 층은 ¥ 드롭 2배 — ${info.objective || ''}`
              : `${dTitle} ${info.floor}층 [${info.floorTypeLabel || '전투층'}] ${info.biome.nameJa} — ${info.objective || ''}`,
            toastDuration: 3600
          }
        };
      },
      consumeRestore: () => consumeSessionRestore('dungeon'),
      onAfterHud: () => {
        dungeonObjectiveShown = hudQuestText.textContent;
      },
      onAfterEnter: (built) => {
        const info = built && built.info;
        if (!info) return;
        const theme = info.theme || info.biome || {};
        spawnDungeonTransitionVfx(dungeonTransitionVfxPlan({
          fromDungeon,
          viaElevator: nextOpts.viaElevator,
          floor: info.floor || f,
          isBossFloor: !!info.isBossFloor,
          accent: theme.accent != null ? theme.accent : theme.accentColor
        }));
      }
    });
  }

  const RETURN_WORLD_TOAST = {
    sapporo: '국내선 항공편을 타고 삿포로에서 시부야역으로 돌아왔어요!',
    okinawa: '국내선 항공편을 타고 오키나와에서 시부야역으로 돌아왔어요!',
    osaka: '신칸센 노조미호를 타고 오사카에서 시부야역으로 돌아왔어요!',
    kyoto: '신칸센 노조미호를 타고 시부야역으로 돌아왔어요!',
    asakusa: '긴자선 전철을 타고 시부야역으로 돌아왔어요!'
  };

  function returnToWorld(opts) {
    const o = opts || {};
    const from = o.from || '';
    const stationPos = from === 'asakusa' ? state.asakusaStationPos
      : ((from === 'kyoto' || from === 'osaka' || from === 'okinawa' || from === 'sapporo') ? state.kyotoStationPos : null);
    let spawnPos = o.spawnPos || null;
    if (!spawnPos && stationPos) {
      const bx = stationPos.x;
      const bz = stationPos.z + 3.2;
      spawnPos = (useOsmWorld && window.ShibuyaMap && window.ShibuyaMap.resolveCollision)
        ? window.ShibuyaMap.resolveCollision(bx, bz, 1.5)
        : { x: bx, z: bz };
    }
    const fromStation = !!RETURN_WORLD_TOAST[from];
    enterZone('world', {
      skipStandUp: true,
      useDoorFade: o.useDoorFade,
      spawnPos,
      spawnYaw: fromStation ? Math.PI : o.spawnYaw,
      syncMeshPos: fromStation,
      toast: o.toast !== undefined ? o.toast : (RETURN_WORLD_TOAST[from] || null),
      questLabel: useOsmWorld ? null : '시부야 간판 · 라멘집 · 1P 파괴 · 보스전',
      onBeforeClear: () => {
        // Cycle 63: leaving by any path invalidates a pending purge
        // exit timer from the run being left.
        if (state.purge) state.purge.runId = (state.purge.runId || 0) + 1;
        // Teleport home: drop any seated state instead of snapping back
        // to a seat in another zone on the next movement tick.
        state.player.seated = null;
      },
      onAfterHud: () => {
        refreshAsakusaStationMarker();
        refreshKyotoStationMarker();
        if (useOsmWorld) updateNpcProgressHud();
      }
    });
  }

  // Cycle 34: one phone-close path. Esc used to hide the modal but
  // leave state.mode === 'phone', freezing movement/HUD logic.
  function closePhone() {
    if (Sound.stopVoice) Sound.stopVoice();
    phoneModal.classList.add('hidden');
    document.body.classList.remove('phone-open');
    if (state.mode === 'phone') {
      const back = state.prevMode;
      state.mode = (back && back !== 'phone' && back !== 'title') ? back : 'world';
    }
    flushAllQueuedVfx();
  }

  function openPhone(tab) {
    if (state.mode === 'title') return;
    state.prevMode = state.mode === 'phone' ? state.prevMode : state.mode;
    state.mode = 'phone';
    // Cycle 38: tier progress gauge (study-ui renderPhoneTab also
    // refreshes this; keep both in sync for the travel fallback).
    const pur = Study && Study.getPurification ? Study.getPurification() : null;
    setGauge(phoneProgFill, pur ? pur.progress : state.purifiedPct);
    phoneProgPct.textContent = pur ? pur.label : state.purifiedPct + '%';
    if (window.KotobaUI && window.KotobaUI.renderPhoneTab) {
      window.KotobaUI.renderPhoneTab(tab || 'home');
    } else {
      renderPhoneTab(tab || 'home');
      withUI((ui) => { if (state.mode === 'phone') ui.renderPhoneTab(tab || 'home'); });
    }
    phoneModal.classList.remove('hidden');
    document.body.classList.add('phone-open');
    Sound.ui();
  }

  function renderPhoneTab(tab) {
    document.querySelectorAll('.p-tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === tab));
    phoneBody.innerHTML = '';
    if (tab === 'travel' || tab === 'home' || tab === 'shiba') {
      // Cycle 543: no fast-travel list in the Kotoba note; the
      // fallback only bridges until study-ui renders the home tab.
      const d = document.createElement('div');
      d.className = 'quest-empty-row';
      d.textContent = tab === 'shiba' ? '옷장 불러오는 중…' : '코토바 노트 불러오는 중…';
      phoneBody.appendChild(d);
    } else {
      const items = tab === 'words' ? Data.codexWords : Data.codexGrammar;
      items.forEach((w) => {
        const d = document.createElement('details');
        d.className = 'fallback-row-wrap';
        const jpHtml = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(w.jp) : w.jp;
        const exHtml = Study && Study.annotateKanjiHtml ? Study.annotateKanjiHtml(w.ex) : w.ex;
        d.innerHTML = `<summary class="quest-row fallback-row"><span class="quest-row-dot" aria-hidden="true"></span><span class="quest-row-main"><strong>${jpHtml}</strong><span>${w.kr}</span></span><span class="mini-tag">JLPT ${w.jlpt}</span><span class="quest-row-chevron" aria-hidden="true">▾</span></summary><div class="forge-row-detail"><div class="card-ex">${exHtml}</div>${tab === 'words' ? '<button type="button" class="tool-pill-btn fallback-speak">♪ 듣기</button>' : ''}</div>`;
        const speak = d.querySelector('.fallback-speak');
        if (speak) speak.addEventListener('click', () => { const m = /\(([^)]+)\)/.exec(w.jp || ''); Sound.speakJP(m ? m[1] : w.jp); });
        phoneBody.appendChild(d);
      });
    }
  }

  // --- TOUCH & INPUT ---
  // Floating joystick (cycle 11): the base spawns where the thumb lands
  // inside the (now larger) zone instead of demanding a fixed 112px
  // target, with a deadzone + response curve for fine control. The base
  // glides home on release.
  const joyBase = joystickZone.querySelector('.joy-base');
  const JOY_MAX_R = 42;
  const JOY_DEADZONE = 0.14;
  let joyOrigin = null; // {x, y} client coords of the floating base center
  function updateJoyVisual(nx, ny) {
    joyKnob.style.transform = `translate(${nx * 34}px, ${ny * 34}px)`;
  }
  function joyHomeCenter() {
    const rect = joystickZone.getBoundingClientRect();
    return { x: rect.left + 56, y: rect.bottom - 56 };
  }
  function placeJoyBase(clientX, clientY, animate) {
    const rect = joystickZone.getBoundingClientRect();
    // Cycle 14 dynamic recentering: the base may follow the thumb beyond
    // the home zone, clamped only to a viewport-safe area.
    const cx = Math.max(56, Math.min(window.innerWidth * 0.58, clientX));
    const cy = Math.max(window.innerHeight * 0.32, Math.min(window.innerHeight - 56, clientY));
    joyOrigin = { x: cx, y: cy };
    if (joyBase) {
      joyBase.style.transition = animate ? 'left 0.18s ease, top 0.18s ease' : 'none';
      joyBase.style.left = `${cx - rect.left - 48}px`;
      joyBase.style.top = `${cy - rect.top - 48}px`;
    }
  }
  function joyCurve(rawMag) {
    if (rawMag <= JOY_DEADZONE) return 0;
    const t = (rawMag - JOY_DEADZONE) / (1 - JOY_DEADZONE);
    return Math.pow(t, 1.25); // finer low-end, full tilt still = full speed
  }
  function handleJoyMove(clientX, clientY) {
    if (!joyOrigin) joyOrigin = joyHomeCenter();
    // Base follows the thumb past the radius (no dead distance on reversal).
    const followed = recenterJoyOrigin(joyOrigin, { x: clientX, y: clientY }, JOY_MAX_R);
    placeJoyBase(followed.x, followed.y, false);
    const dx = clientX - joyOrigin.x;
    const dy = clientY - joyOrigin.y;
    const rawDist = Math.hypot(dx, dy);
    const dist = Math.min(JOY_MAX_R, rawDist);
    const ang = Math.atan2(dy, dx);
    const mag = joyCurve(dist / JOY_MAX_R);
    state.joy.x = Math.cos(ang) * mag;
    state.joy.y = Math.sin(ang) * mag;
    updateJoyVisual((Math.cos(ang) * dist) / JOY_MAX_R, (Math.sin(ang) * dist) / JOY_MAX_R);
  }
  function resetJoy() {
    state.joy.active = false; state.joy.touchId = null; state.joy.x = 0; state.joy.y = 0;
    state.player.sprint = false;
    if (joyBase) joyBase.classList.remove('sprinting');
    updateJoyVisual(0, 0);
    const home = joyHomeCenter();
    placeJoyBase(home.x, home.y, true);
    joyOrigin = null;
  }

  /*INPUT-CLAIM-CORE-START*/
  // Cycle 252: a drag has exactly one owner. The joystick zone used
  // to accept every touchstart, so a second finger (or palm) landing
  // in the zone stole the stick mid-move: the base teleported, the
  // original thumb went dead, and lifting the thief reset the stick
  // while the first thumb was still down. A mouse press during a
  // touch drag (hybrid devices) stole it the same way, and releasing
  // the right/middle button ended a left-button drag because mouseup
  // never checked which button came up. First claim wins; only the
  // primary button's release ends a mouse drag.
  function inputClaimDecision(active) {
    return active ? 'ignore' : 'claim';
  }
  function mouseReleaseEndsDrag(button) {
    return button === 0;
  }
  /*INPUT-CLAIM-CORE-END*/
  joystickZone.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (inputClaimDecision(state.joy.active) !== 'claim') return;
    const t = e.changedTouches[0];
    if (!t) return;
    state.joy.active = true;
    state.joy.touchId = t.identifier;
    placeJoyBase(t.clientX, t.clientY, false);
    handleJoyMove(t.clientX, t.clientY);
  }, { passive: false });
  joystickZone.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // right/middle click: menu/autoscroll, not a drag
    if (inputClaimDecision(state.joy.active) !== 'claim') return;
    state.joy.active = true;
    state.joy.touchId = null;
    placeJoyBase(e.clientX, e.clientY, false);
    handleJoyMove(e.clientX, e.clientY);
  });

  // Pinch zoom (cycle 14): two camera fingers only. The joystick finger
  // lives on joystickZone, never reaches this handler, and keeps moving
  // the player while the other hand pinches.
  const pinch = { active: false, idA: null, idB: null, ax: 0, ay: 0, bx: 0, by: 0, startPinch: 0, startDist: 0, suppressId: null };
  function camDistRange() {
    // Cycle 403: rooms doubled again (12-20m, 62m floors); keep the
    // camera far/high enough that walls stop filling the view.
    if (state.mode === 'dungeon') return [22, 56];
    const def = getZoneDef(state.mode);
    if (def && def.camera && Array.isArray(def.camera.distRange)) {
      return def.camera.distRange;
    }
    return [14, 38];
  }
  function getCamDist() {
    return state.mode === 'interior' ? state.interiorCam.dist : state.cam.dist;
  }
  function setCamDist(v) {
    const range = camDistRange();
    const dist = clampNum(v, range[0], range[1], getCamDist());
    if (state.mode === 'interior') state.interiorCam.dist = dist;
    else state.cam.dist = dist;
    if (state.mode === 'world') controlsSettings.camDist = dist;
    return dist;
  }
  function pinchAllowedMode() {
    return isOrbitCameraMode() || state.mode === 'interior';
  }

  renderer.domElement.addEventListener('touchstart', (e) => {
    for (const t of e.changedTouches) {
      if (pinch.active || t.identifier === pinch.suppressId) continue;
      if (state.camDrag.active && t.identifier !== state.camDrag.touchId && pinchAllowedMode()) {
        // Second camera finger: switch from drag-rotate to pinch-zoom.
        pinch.active = true;
        pinch.idA = state.camDrag.touchId;
        pinch.ax = state.camDrag.lastX; pinch.ay = state.camDrag.lastY;
        pinch.idB = t.identifier;
        pinch.bx = t.clientX; pinch.by = t.clientY;
        pinch.startPinch = Math.hypot(pinch.bx - pinch.ax, pinch.by - pinch.ay);
        pinch.startDist = getCamDist();
        state.camDrag.active = false; state.camDrag.touchId = null;
        lastCamDragAt = performance.now();
        continue;
      }
      // Movement-thumb territory is bottom-left (bottom-right in lefty
      // mode); camera drag starts on the opposite side or upper area.
      const camSide = controlsSettings.lefty
        ? t.clientX < window.innerWidth * 0.58
        : t.clientX > window.innerWidth * 0.42;
      if (!state.camDrag.active && (camSide || t.clientY < window.innerHeight * 0.55)) {
        state.camDrag.active = true;
        state.camDrag.touchId = t.identifier;
        state.camDrag.lastX = t.clientX;
        state.camDrag.lastY = t.clientY;
      }
    }
  }, { passive: true });
  renderer.domElement.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return; // right/middle click: menu/autoscroll, not a drag
    if (pinch.active || inputClaimDecision(state.camDrag.active) !== 'claim') return;
    state.camDrag.active = true;
    state.camDrag.touchId = null;
    state.camDrag.lastX = e.clientX;
    state.camDrag.lastY = e.clientY;
  });

  window.addEventListener('touchmove', (e) => {
    if (pinch.active) e.preventDefault();
    for (const t of e.changedTouches) {
      if (state.joy.active && t.identifier === state.joy.touchId) handleJoyMove(t.clientX, t.clientY);
      else if (pinch.active && (t.identifier === pinch.idA || t.identifier === pinch.idB)) {
        if (t.identifier === pinch.idA) { pinch.ax = t.clientX; pinch.ay = t.clientY; }
        else { pinch.bx = t.clientX; pinch.by = t.clientY; }
        const curPinch = Math.hypot(pinch.bx - pinch.ax, pinch.by - pinch.ay);
        const range = camDistRange();
        setCamDist(pinchZoomDist(pinch.startDist, pinch.startPinch, curPinch, range[0], range[1]));
        lastCamDragAt = performance.now();
      } else if (state.camDrag.active && t.identifier === state.camDrag.touchId) {
        applyCameraDelta(t.clientX - state.camDrag.lastX, t.clientY - state.camDrag.lastY);
        state.camDrag.lastX = t.clientX;
        state.camDrag.lastY = t.clientY;
      }
    }
  }, { passive: false });

  window.addEventListener('mousemove', (e) => {
    // Cycle 202: if the button came up outside the window, the first
    // mousemove back inside (buttons === 0) ends the drag instead of
    // steering the player/camera with no button held.
    if (mouseDragStale(state.joy.active, state.joy.touchId, e.buttons)) resetJoy();
    if (mouseDragStale(state.camDrag.active, state.camDrag.touchId, e.buttons)) {
      state.camDrag.active = false;
    }
    if (state.joy.active && state.joy.touchId === null) handleJoyMove(e.clientX, e.clientY);
    if (state.camDrag.active && state.camDrag.touchId === null) {
      applyCameraDelta(e.clientX - state.camDrag.lastX, e.clientY - state.camDrag.lastY);
      state.camDrag.lastX = e.clientX;
      state.camDrag.lastY = e.clientY;
    }
  });

  function endInputs(e) {
    if (e.changedTouches) {
      for (const t of e.changedTouches) {
        if (state.joy.active && t.identifier === state.joy.touchId) resetJoy();
        if (pinch.active && (t.identifier === pinch.idA || t.identifier === pinch.idB)) {
          // Remaining finger must not resume drag-rotate (camera jump);
          // suppress it until it lifts too.
          pinch.suppressId = t.identifier === pinch.idA ? pinch.idB : pinch.idA;
          pinch.active = false; pinch.idA = null; pinch.idB = null;
          saveControlsSettings();
        } else if (t.identifier === pinch.suppressId) {
          pinch.suppressId = null;
        }
        if (state.camDrag.active && t.identifier === state.camDrag.touchId) {
          state.camDrag.active = false; state.camDrag.touchId = null;
          lastCamDragAt = performance.now();
        }
      }
    } else {
      // Only the primary button owns mouse drags (cycle 252):
      // releasing right/middle mid-drag must not end them, and a
      // touch-owned stick/camera ignores mouse releases entirely.
      if (!mouseReleaseEndsDrag(e.button)) return;
      if (state.joy.active && state.joy.touchId === null) resetJoy();
      if (state.camDrag.touchId === null) state.camDrag.active = false;
    }
  }
  window.addEventListener('touchend', endInputs);
  window.addEventListener('touchcancel', endInputs);
  window.addEventListener('mouseup', endInputs);

  // Cycle 202: held-input reset on focus loss. keyup/mouseup/touchend
  // are not delivered when the window loses focus first (Alt-Tab, OS
  // dialog, app switch, incoming call), so movement keys, Shift
  // sprint, joystick, camera drag, pinch and the ougi long-press
  // timer used to stick until the same input was pressed again.
  let ougiPressTimer = null, ougiLongPressed = false;
  function clearHeldInputs() {
    Object.keys(state.keys).forEach((code) => { state.keys[code] = false; });
    state.inputBuffer.attack = 0;
    state.inputBuffer.dash = 0;
    state.inputBuffer.jump = 0;
    state.camDrag.active = false;
    state.camDrag.touchId = null;
    if (pinch.active) saveControlsSettings();
    pinch.active = false; pinch.idA = null; pinch.idB = null;
    pinch.suppressId = null;
    clearTimeout(ougiPressTimer);
    ougiPressTimer = null;
    resetJoy();
    state.pad.x = 0; state.pad.y = 0; state.pad.mag = 0; // cycle 208
    // Cycle 253: keep the pad button/stick baseline across focus
    // loss -- emptying it made a button held through Alt-Tab fire
    // as a fresh press on return. state.pad above already zeroes
    // movement until the next poll refills it.
  }
  window.addEventListener('blur', () => {
    if (inputResetOnEvent('blur')) clearHeldInputs();
  });
  window.addEventListener('pagehide', () => {
    if (inputResetOnEvent('pagehide')) clearHeldInputs();
  });
  document.addEventListener('visibilitychange', () => {
    if (inputResetOnEvent('visibilitychange', document.visibilityState)) {
      clearHeldInputs();
    }
  });

  // Cycle 206: screen wake lock (see wakeLockDecision). Acquired at
  // game start, released by the browser when the page hides, and
  // re-acquired when it becomes visible again or on the next user
  // gesture after a failure/system release (15s cooldown inside the
  // decision, so a permanently denied lock never spams requests).
  let wakeLockSentinel = null, wakeLockPending = false;
  let wakeLockFailedAt = 0, wakeLockStarted = false;
  function syncWakeLock() {
    const supported = !!(navigator.wakeLock && navigator.wakeLock.request);
    const decision = wakeLockDecision({
      supported,
      started: wakeLockStarted,
      visible: document.visibilityState === 'visible',
      hasLock: !!wakeLockSentinel,
      pending: wakeLockPending,
      sinceFailMs: wakeLockFailedAt ? Date.now() - wakeLockFailedAt : Infinity,
    });
    if (decision === 'release') {
      const sentinel = wakeLockSentinel;
      wakeLockSentinel = null;
      try { sentinel.release().catch(() => {}); } catch (e) { /* already gone */ }
      return;
    }
    if (decision !== 'request') return;
    wakeLockPending = true;
    navigator.wakeLock.request('screen').then((sentinel) => {
      wakeLockPending = false;
      // Hidden (or stopped) while the request was in flight: the
      // browser may hand back a lock we no longer want.
      if (!wakeLockStarted || document.visibilityState !== 'visible') {
        try { sentinel.release().catch(() => {}); } catch (e) { /* ignore */ }
        return;
      }
      wakeLockSentinel = sentinel;
      sentinel.addEventListener('release', () => {
        if (wakeLockSentinel === sentinel) wakeLockSentinel = null;
        // A release while still visible is the system taking the
        // lock back (low battery / power saving): cool down instead
        // of immediately re-requesting in a loop. Hide-triggered
        // releases need no cooldown -- visibility return retries.
        if (document.visibilityState === 'visible') wakeLockFailedAt = Date.now();
      });
    }).catch(() => {
      wakeLockPending = false;
      wakeLockFailedAt = Date.now();
    });
  }
  document.addEventListener('visibilitychange', syncWakeLock);
  window.addEventListener('pointerdown', syncWakeLock, { passive: true });
  window.addEventListener('keydown', syncWakeLock);

  // Cycle 203: publish the virtual-keyboard inset as --kb-inset so
  // bottom-anchored surfaces (chat panel, phone sheet, study dialog)
  // lift above the keyboard, and scroll the focused text entry into
  // the visible part of its scroll container once the keyboard
  // settles. Android Chrome gets interactive-widget=resizes-content
  // (layout viewport shrinks, inset stays 0, dvh adapts); iOS Safari
  // ignores that and is covered by the visualViewport path.
  let kbInsetPx = 0, kbScrollTimer = null;
  function scheduleKbFocusScroll() {
    clearTimeout(kbScrollTimer);
    kbScrollTimer = setTimeout(() => {
      const el = document.activeElement;
      if (!el || kbInsetPx <= 0) return;
      if (!isTextEntryTarget(el.tagName, el.type, el.isContentEditable)) return;
      // Only scroll when a real scroll container (phone-body /
      // dialog-body) holds the entry: scrollIntoView would otherwise
      // scroll overflow:hidden ancestors (#game-root) and shift the
      // whole HUD. The chat panel needs no scroll -- CSS lifts it.
      let node = el.parentElement, inScroller = false;
      while (node && node !== document.body) {
        const oy = window.getComputedStyle(node).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight) {
          inScroller = true; break;
        }
        node = node.parentElement;
      }
      if (!inScroller) return;
      try { el.scrollIntoView({ block: 'center', behavior: 'auto' }); } catch (e) { /* best-effort */ }
    }, 160);
  }
  function syncKeyboardInset() {
    const vv = window.visualViewport;
    const next = vv ? keyboardInset(window.innerHeight, vv.height, vv.offsetTop) : 0;
    if (next === kbInsetPx) return;
    kbInsetPx = next;
    document.documentElement.style.setProperty('--kb-inset', next + 'px');
    document.body.classList.toggle('kb-open', next > 0);
    if (next > 0) scheduleKbFocusScroll();
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', syncKeyboardInset);
    window.visualViewport.addEventListener('scroll', syncKeyboardInset);
  }
  document.addEventListener('focusin', (e) => {
    const el = e.target;
    if (el && isTextEntryTarget(el.tagName, el.type, el.isContentEditable)) {
      syncKeyboardInset();
      scheduleKbFocusScroll();
    }
  });

  function applyCameraDelta(dx, dy) {
    dy = cameraPitchDelta(dy, controlsSettings.invertCamY);
    const sens = controlsSettings.camSens;
    lastCamDragAt = performance.now();
    alignHoldTime = 0;
    if (state.mode === 'purge') {
      state.purge.yaw = Math.max(-0.62, Math.min(0.62, state.purge.yaw - dx * 0.0045 * sens));
      state.purge.pitch = Math.max(-0.28, Math.min(0.48, state.purge.pitch - dy * 0.004 * sens));
    } else if (state.mode === 'interior') {
      state.interiorCam.yaw -= dx * 0.0065 * sens;
      state.interiorCam.pitch = Math.max(0.28, Math.min(1.28, state.interiorCam.pitch + dy * 0.0045 * sens));
    } else if (state.mode === 'boss') {
      // Fixed cinematic boss camera: drag is a no-op here. Rotating
      // cam.yaw would rotate the movement axis while the camera stays
      // put (cycle 6 diagnosis B6 camera bug).
    } else if (isOrbitCameraMode()) {
      state.cam.yaw -= dx * 0.006 * sens;
      state.cam.pitch = Math.max(0.42, Math.min(1.22, state.cam.pitch + dy * 0.0045 * sens));
    }
  }

  /*WHEEL-ZOOM-CORE-START*/
  // Cycle 251: wheel deltaY is not pixels everywhere. Firefox
  // reports lines (deltaMode 1, typically 3 per notch), so the old
  // deltaY * 0.015 zoomed ~33x slower than Chrome's 100px notch;
  // page mode (deltaMode 2) slammed straight into the clamp.
  // Trackpad pinch arrives as ctrl+wheel with tiny deltas and
  // barely moved the camera, and every event in a trackpad scroll
  // stream synchronously wrote localStorage. Normalize to
  // pixel-equivalents, cap one event's step, and debounce the save.
  function wheelZoomDelta(deltaY, deltaMode, ctrlKey) {
    const dy = Number(deltaY);
    if (!Number.isFinite(dy) || dy === 0) return 0;
    let px = dy;
    if (deltaMode === 1) px = dy * 33;
    else if (deltaMode === 2) px = dy * 400;
    else if (ctrlKey) px = dy * 8;
    px = Math.max(-120, Math.min(120, px));
    return px * 0.015;
  }
  /*WHEEL-ZOOM-CORE-END*/
  const wheelZoomStats = { events: 0, saves: 0 };
  let controlsSaveTimer = null;
  function scheduleControlsSave() {
    if (controlsSaveTimer) clearTimeout(controlsSaveTimer);
    controlsSaveTimer = setTimeout(() => {
      controlsSaveTimer = null;
      wheelZoomStats.saves++;
      saveControlsSettings();
    }, 400);
  }
  function flushControlsSave() {
    if (!controlsSaveTimer) return;
    clearTimeout(controlsSaveTimer);
    controlsSaveTimer = null;
    wheelZoomStats.saves++;
    saveControlsSettings();
  }
  window.addEventListener('pagehide', flushControlsSave);
  renderer.domElement.addEventListener('wheel', (e) => {
    if (!pinchAllowedMode()) return;
    const delta = wheelZoomDelta(e.deltaY, e.deltaMode, !!e.ctrlKey);
    if (!delta) return;
    wheelZoomStats.events++;
    setCamDist(getCamDist() + delta);
    if (state.mode === 'world') scheduleControlsSave();
  }, { passive: true });

  // Cycle 205: is the focused element a button/link, and was it
  // focused by keyboard rather than left over from a mouse click?
  // :focus-visible alone is not enough: Chrome keeps matching it
  // for mouse focus once the keyboard has been used. Track the
  // focus modality ourselves -- Tab means keyboard focus
  // navigation, any pointer press means pointer -- and require
  // both. Drives enterKeyDecision above.
  let lastFocusModality = 'pointer';
  // Cycle 208: gamepad polling. Browsers expose controllers only
  // through polling (no button events), so tick() calls this each
  // frame. Left stick feeds state.pad (merged into movement and
  // sprint above), right stick drives the same applyCameraDelta
  // path as drag, buttons fire on rising edges into the exact
  // keyboard actions. Modal-open presses are ignored except the
  // phone toggle, mirroring the keydown modal gate.
  let padPrevButtons = [];
  let padPrevKey = null; // cycle 253 pad identity baseline
  let padToastShown = false;
  let padPrevStickDir = null;
  // Cycle 210: top open UI layer for gamepad focus navigation.
  // The back-button stack (boot-loader) already knows the order;
  // fall back to visibility checks when it is unavailable. The
  // death modal is a forced choice: focus/activate work, B does
  // not dismiss it (mirrors the back-button exclusion).
  function padTopLayer() {
    const dialogs = document.querySelectorAll('dialog[open]');
    if (dialogs.length) return { el: dialogs[dialogs.length - 1], forced: false };
    if (deathModal && !deathModal.classList.contains('hidden')) {
      return { el: deathModal, forced: true };
    }
    const byId = {
      phone: phoneModal, dialogue: dlgModal, ougi: ougiModal,
      'controls-panel': document.getElementById('controls-panel'),
      'pet-quick-menu': document.getElementById('pet-quick-menu'),
      chat: document.getElementById('mp-chat-panel')
    };
    try {
      const stack = window.KotobaBackLayers
        ? window.KotobaBackLayers.state().stack : [];
      for (let i = stack.length - 1; i >= 0; i--) {
        const el = byId[stack[i]]
          || (stack[i].indexOf('dialog:') === 0
            ? document.getElementById(stack[i].slice(7)) : null);
        if (el && !el.classList.contains('hidden')) return { el, forced: false };
      }
    } catch (e) { /* fall through to visibility checks */ }
    for (const el of [byId.chat, byId['controls-panel'], ougiModal, dlgModal, phoneModal]) {
      if (el && !el.classList.contains('hidden')) return { el, forced: false };
    }
    return null;
  }
  function padFocusables(root) {
    const sel = 'button, a[href], input, select, textarea, summary, [tabindex]';
    return Array.from(root.querySelectorAll(sel)).filter((el) => {
      if (el.disabled || el.tabIndex < 0) return false;
      if (el.type === 'hidden') return false;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return false;
      const cs = window.getComputedStyle(el);
      return cs.display !== 'none' && cs.visibility !== 'hidden';
    });
  }
  function padMoveFocus(root, delta) {
    const items = padFocusables(root);
    if (!items.length) return;
    const cur = items.indexOf(document.activeElement);
    const next = items[padFocusStep(cur, items.length, delta)];
    if (next) {
      // Script focus does not reliably match :focus-visible, so
      // pad navigation turns on an explicit focus ring (removed
      // on the next pointer press, cycle 210).
      document.body.classList.add('pad-ui-nav');
      lastFocusModality = 'keyboard';
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest' });
    }
  }
  function padActivate(root) {
    const items = padFocusables(root);
    const el = document.activeElement;
    if (!el || items.indexOf(el) < 0) { padMoveFocus(root, 1); return; }
    // Text entry keeps focus; typing itself is keyboard/touch.
    if (isTextEntryTarget(el.tagName, el.type, el.isContentEditable)) return;
    el.click();
  }
  function pollGamepad(dt) {
    let gp = null;
    try {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const cand of pads) { if (cand && cand.connected) { gp = cand; break; } }
    } catch (e) { gp = null; }
    if (!gp) {
      if (state.pad.connected) {
        state.pad.connected = false;
        state.pad.x = 0; state.pad.y = 0; state.pad.mag = 0;
        padPrevButtons = []; padPrevStickDir = null; padPrevKey = null;
      }
      return;
    }
    // Cycle 253: first sight of this pad (connect, reconnect, or
    // the poll falling through to a different pad) baselines its
    // held buttons instead of firing them as fresh presses.
    const padKey = padIdentityKey(gp);
    const padBaseline = padBaselineDecision(padPrevKey, padKey) === 'baseline';
    padPrevKey = padKey;
    if (!state.pad.connected) {
      state.pad.connected = true;
      if (!padToastShown) {
        padToastShown = true;
        showToast('게임패드 연결됐어요. 왼쪽 스틱 이동 · 오른쪽 스틱 카메라 · A 상호작용/점프 · X 공격', 4600);
      }
    }
    const axes = gp.axes || [];
    // Cycle 210: detect the UI layer before feeding the world, so
    // neither stick moves the hero or camera behind an open window.
    const layer = state.mode === 'title' ? null : padTopLayer();
    const left = gamepadStick(axes[0], axes[1]);
    state.pad.x = left.x; state.pad.y = left.y; state.pad.mag = left.mag;
    const right = gamepadStick(axes[2], axes[3]);
    if (!layer && right.mag > 0 && dt > 0) {
      // ~420px/sec drag equivalent at full tilt.
      applyCameraDelta(right.x * 420 * dt, right.y * 420 * dt);
    }
    const cur = (gp.buttons || []).map((b) => !!(b && (b.pressed || b.value > 0.5)));
    const edges = padBaseline ? [] : gamepadPressedEdges(padPrevButtons, cur);
    padPrevButtons = cur;
    // Cycle 210: a UI layer is open -- the pad drives focus, not
    // the world. Stick shoves move focus one step, D-pad too, A
    // activates, B closes the top layer through the same history
    // sentinel as Android back, Start toggles the note.
    const stickDir = padStickDirection(axes[0], axes[1]);
    const stickEdge = padBaseline ? null : padDirectionEdge(padPrevStickDir, stickDir);
    padPrevStickDir = stickDir;
    if (layer) {
      state.pad.x = 0; state.pad.y = 0; state.pad.mag = 0;
      if (stickEdge === 'down' || stickEdge === 'right') padMoveFocus(layer.el, 1);
      else if (stickEdge === 'up' || stickEdge === 'left') padMoveFocus(layer.el, -1);
      for (const idx of edges) {
        const ui = gamepadUiAction(idx);
        if (!ui) continue;
        if (ui === 'focus-next') padMoveFocus(layer.el, 1);
        else if (ui === 'focus-prev') padMoveFocus(layer.el, -1);
        else if (ui === 'activate') padActivate(layer.el);
        else if (ui === 'back') {
          if (!layer.forced) { try { window.history.back(); } catch (e) { /* nowhere */ } }
        } else if (ui === 'phone-toggle') {
          if (layer.el === phoneModal) closePhone();
          else if (!layer.forced) { try { window.history.back(); } catch (e) { /* nowhere */ } }
        }
      }
      return;
    }
    if (!edges.length) return;
    for (const idx of edges) {
      const action = gamepadButtonAction(idx);
      if (!action) continue;
      if (action === 'phone') { if (state.mode !== 'title') openPhone('home'); continue; }
      if (state.mode === 'title') {
        if (action === 'interact-jump' || action === 'attack') startGame();
        continue;
      }
      if (action === 'interact-jump') {
        if (state.nearestInteract) triggerInteract(state.nearestInteract);
        else performJump();
      } else if (action === 'attack') performSlash();
      else if (action === 'dash') performDash();
      else if (action === 'pet') triggerPetCommandAttack();
      else if (action === 'ougi') startOugiChant();
      else if (action === 'potion') useQuickPotion();
      else if (action === 'map') { const mm = document.getElementById('minimap-wrap'); if (mm) mm.click(); }
      else if (action.indexOf('choice-') === 0) {
        const n = Number(action.slice(7));
        if (state.boss.parryActive) { const btns = parryChoices.querySelectorAll('button'); if (btns[n]) btns[n].click(); }
        else if (chant.active) { const btns = chantChoices.querySelectorAll('button'); if (btns[n] && !btns[n].disabled) btns[n].dispatchEvent(new PointerEvent('pointerdown')); }
      }
    }
  }

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Tab') lastFocusModality = 'keyboard';
  }, true);
  window.addEventListener('pointerdown', () => {
    lastFocusModality = 'pointer';
    document.body.classList.remove('pad-ui-nav'); // cycle 210
  }, true);
  function focusedButtonInfo() {
    const el = document.activeElement;
    if (!el || el === document.body) return { focusIsButton: false, focusVisible: false };
    const tag = el.tagName;
    const focusIsButton = tag === 'BUTTON'
      || (tag === 'A' && el.hasAttribute && el.hasAttribute('href'))
      || (el.getAttribute && el.getAttribute('role') === 'button');
    let focusVisible = false;
    if (focusIsButton && lastFocusModality === 'keyboard' && el.matches) {
      try { focusVisible = el.matches(':focus-visible'); } catch (err) { focusVisible = false; }
    }
    return { focusIsButton, focusVisible };
  }
  // Cycle 205: drop focus from pointer-clicked world HUD buttons so
  // it cannot linger into gameplay. Overlay UI keeps focus.
  // Capture phase + deferred blur: some HUD handlers stopPropagation
  // (btn-controls), and the click handlers must run first.
  document.addEventListener('click', (e) => {
    const el = e.target && e.target.closest
      ? e.target.closest('button, a[href]') : null;
    if (!el) return;
    const inOverlay = !!el.closest(
      '#phone-modal, #dialogue-modal, #ougi-modal, #death-modal, '
      + '#parry-modal, #controls-panel, #mp-chat-panel, dialog');
    if (shouldBlurAfterPointerClick(e.detail, inOverlay)) {
      setTimeout(() => { if (document.activeElement === el) el.blur(); }, 0);
    }
  }, true);

  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable)) return;
    if (document.querySelector('dialog[open]')) return;
    // Cycle 260: Ctrl/Cmd/Alt combos are browser/OS shortcuts,
    // never game actions (and must not set movement keys).
    if (modifierShortcutDecision(e) === 'browser') return;
    const layerShown = (id) => { const el = document.getElementById(id); return !!(el && !el.classList.contains('hidden')); };
    const modalOpen = worldKeyLayerDecision({
      phone: !phoneModal.classList.contains('hidden'),
      dialogue: !dlgModal.classList.contains('hidden'),
      ougi: !ougiModal.classList.contains('hidden'),
      death: !!(deathModal && !deathModal.classList.contains('hidden')),
      controls: layerShown('controls-panel'),
      chat: layerShown('mp-chat-panel'),
      petMenu: layerShown('pet-quick-menu')
    }) === 'layer';
    // Cycle 216: Escape is owned by boot-loader's layer stack
    // (same top-layer close as the back button, close buttons
    // restore the mode behind phone/dialogue). No second Esc
    // handler here, or one press could close two layers.
    if (modalOpen) return;

    const code = numpadCodeDecision(e.code); // cycle 262
    state.keys[code] = true;
    // Cycle 205: Enter belongs to the game unless a keyboard-focused
    // button claims it (see enterKeyDecision). Space keeps its
    // jump/start role; Enter is the activation key in the world.
    if (code === 'Enter') {
      const decision = enterKeyDecision({
        mode: state.mode,
        nearestInteract: !!state.nearestInteract,
        ...focusedButtonInfo()
      });
      if (decision === 'pass') return;
      e.preventDefault();
      if (!e.repeat && decision === 'start') startGame();
      else if (!e.repeat && decision === 'interact') triggerInteract(state.nearestInteract);
      return;
    }
    if (state.mode === 'title' && code === 'Space') {
      const info = focusedButtonInfo();
      if (info.focusIsButton && info.focusVisible) return;
      e.preventDefault();
      if (!e.repeat) startGame();
      return;
    }
    // Single light press of Space / E / F immediately opens nearby Quest / NPC / Shop / Portal popup!
    const isInteractKey = code === 'KeyE' || code === 'KeyF' || code === 'Space';
    if (isInteractKey && state.nearestInteract) {
      e.preventDefault();
      if (!e.repeat) triggerInteract(state.nearestInteract);
      return;
    }
    if (code === 'Space') { e.preventDefault(); if (!e.repeat) performJump(); }
    if (code === 'KeyJ') performSlash();
    if ((code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') && !e.repeat) performDash();
    if (code === 'KeyR' && !e.repeat) triggerPetCommandAttack();
    if (code === 'KeyQ' && !e.repeat) { if (e.shiftKey) openOugiModal(); else startOugiChant(); }
    if (/^Digit[1-9]$/.test(code) && !e.repeat) {
      const n = Number(code.slice(5)) - 1;
      if (state.boss.parryActive) { const btns = parryChoices.querySelectorAll('button'); if (btns[n]) btns[n].click(); }
      else if (chant.active) { const btns = chantChoices.querySelectorAll('button'); if (btns[n] && !btns[n].disabled) btns[n].dispatchEvent(new PointerEvent('pointerdown')); }
    }
    if (code === 'KeyH' && !e.repeat) useQuickPotion();
    if (code === 'KeyP') openPhone('home');
    if (code === 'KeyC' && !e.repeat && state.mode !== 'title') openCurrentPhotoCard();
    if (code === 'KeyM' && !e.repeat) { const mm = document.getElementById('minimap-wrap'); if (mm) mm.click(); }
  });
  window.addEventListener('keyup', (e) => { state.keys[numpadCodeDecision(e.code)] = false; });

  let startGamePending = false;
  let startGameRpgAttempted = false;
  const startBtnHtml = btnStartGame ? btnStartGame.innerHTML : '';
  function setStartPending(pending) {
    if (!btnStartGame) return;
    btnStartGame.disabled = !!pending;
    btnStartGame.setAttribute('aria-busy', pending ? 'true' : 'false');
    btnStartGame.innerHTML = pending ? '불러오는 중… <span class="jp-sub">渋谷へ</span>' : startBtnHtml;
  }
  function startGame() {
    if (startGamePending) return;
    // Cycle 34: entering the world is also a retry opportunity for
    // any dataset that failed at boot (fire-and-forget; the world
    // itself starts degraded rather than blocking on it).
    if (Study && Study.retryFailedData && Study.getFailedData
      && Study.getFailedData().length) {
      Study.retryFailedData().catch(() => {});
    }
    // Cycle 15: onboarding skip decision reads RPG state (kills/quests);
    // wait for the lazy rpg module so returning players are not sent
    // back through the first-minute script. Pet loads alongside. One
    // attempt only: on load failure the game still starts (degraded).
    if (!window.KotobaRpg && window.KotobaLazy && !startGameRpgAttempted) {
      startGamePending = true;
      startGameRpgAttempted = true;
      // Cycle 34: visible pending state on the title card — the old
      // toast went to the hidden HUD, so START looked unresponsive.
      setStartPending(true);
      showBootStatus('모험 자료를 불러오는 중이에요…');
      const settle = () => { startGamePending = false; setStartPending(false); startGame(); };
      window.KotobaLazy.load('pet').then(ensurePetInit).catch(() => {});
      window.KotobaLazy.load('rpg').then(settle).catch(settle);
      return;
    }
    hideBootStatus();
    wakeLockStarted = true; // cycle 206: keep the screen on while playing/reading
    syncWakeLock();
    titleScreen.classList.add('hidden');
    // Cycle 725: keyboard/gamepad start leaves focus on the now-
    // hidden start button, and Enter in the world (205: a
    // keyboard-focused button claims it) re-clicked it, re-running
    // startGame (teleport home, onboarding/music restart). Pointer
    // start was already blurred by 205; blur any title focus here.
    if (document.activeElement && titleScreen.contains(document.activeElement)
        && document.activeElement.blur) document.activeElement.blur();
    // Cycle 60: restore the last session (zone/position/vitals) when
    // one exists; a pending death settlement takes precedence and
    // keeps the old spawn + modal path.
    const sessionSnap = loadPendingDeath() ? null : loadSessionSnapshot();
    if (sessionSnap) {
      state.hp = sessionSnap.hp;
      state.sp = sessionSnap.sp;
      state.ougi = sessionSnap.ougi;
      pendingSessionRestore = sessionSnap;
      if (sessionSnap.zone === 'outskirts') { returnToWorld(); enterOutskirts(); }
      else if (sessionSnap.zone === 'dungeon') { returnToWorld(); enterDungeon(sessionSnap.floor, { dungeonId: sessionSnap.dungeonId || 'shibuya' }); }
      else if (sessionSnap.zone === 'interior') {
        const shop = Study && Study.db && Study.db.shops
          ? Study.db.shops.find((sh) => sh.id === sessionSnap.shopId) : null;
        returnToWorld();
        if (shop) enterShop(shop);
        else if (sessionSnap.shopCfg && sessionSnap.shopReturn) {
          // Cycle 592: village shop — re-enter its interior and put
          // back the village return point enterVillageShop captured
          // from the (world-spawn) restore position.
          enterVillageShop(sessionSnap.shopCfg, sessionSnap.shopReturn.zone);
          state.shopReturn = { ...sessionSnap.shopReturn };
        } else pendingSessionRestore = null;
      } else if (sessionSnap.zone && sessionSnap.zone !== 'world' && getZoneDef(sessionSnap.zone)) {
        returnToWorld();
        enterZone(sessionSnap.zone);
      } else {
        returnToWorld();
        if (consumeSessionRestore('world') && useOsmWorld && window.ShibuyaMap) {
          const fixed = window.ShibuyaMap.resolveCollision(state.player.x, state.player.z, 1.5);
          state.player.x = fixed.x;
          state.player.z = fixed.z;
        }
      }
      updateHudBars();
      if (state.hp > state.maxHp) state.hp = state.maxHp;
      showToast('이전 위치에서 이어서 시작합니다.', 2600);
    } else {
      returnToWorld();
    }
    Sound.ui();
    if (Sound.startMusic) Sound.startMusic(); // user gesture: BGM may start
    // Cycle 12: first-minute onboarding script for new players;
    // returning players skip and get the old first-goal toast.
    initOnboarding();
    // Cycle 44: a death settlement left open across refresh reopens
    // here instead of being erased by the reload.
    const pendingDeath = loadPendingDeath();
    if (pendingDeath && !deathCtx) {
      state.hp = 0;
      openDeathModal(pendingDeath.source, pendingDeath);
      updateHudBars();
    }
    // Cycle 21: Christmas-week greeting on first entry (delayed so
    // it does not clobber the onboarding/first-goal toast).
    setTimeout(maybeAnnounceChristmas, 1800);
  }

  function interactWithNpc(npc) {
    if (!npc || !Study || !Study.db.loaded) return;
    if (!window.KotobaUI) { withUI(lazyRetryStillHere(() => interactWithNpc(npc))); return; }
    Sound.ui();
    const cameFromInterior = state.mode === 'interior';
    const returnMode = state.mode;
    // Cycle 565: which town this NPC conversation belongs to, for
    // conversation quests. Village shop interiors remember their
    // return zone; Shibuya street/interior is 'shibuya'; roads and
    // dungeons belong to no town quest.
    const questTown = cameFromInterior
      ? ((state.shopReturn && state.shopReturn.zone && state.shopReturn.zone !== 'world')
        ? state.shopReturn.zone : 'shibuya')
      : (returnMode === 'world' ? 'shibuya'
        : (getZoneDef(returnMode) && getZoneDef(returnMode).townId === returnMode ? returnMode : null));
    const returnZoneSys = getCustomZoneSystem(returnMode);
    state.prevMode = state.mode;
    state.mode = 'dialogue';
    state.activeDlg = { ...npc, kind: 'osm_npc' };
    hudLayer.classList.add('hidden');
    if (petQuickMenu) petQuickMenu.classList.add('hidden');
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
    if (window.ShibuyaNpcs) window.ShibuyaNpcs.hideAllLabels();
    if (window.ShibuyaProps && window.ShibuyaProps.hideChatBubbles) window.ShibuyaProps.hideChatBubbles();
    if (window.ShibuyaPet && window.ShibuyaPet.hideBubble) window.ShibuyaPet.hideBubble();
    if (returnZoneSys && returnZoneSys.hideLabels) returnZoneSys.hideLabels();
    standUpFromSeat();
    if (cameFromInterior && window.ShibuyaInteriors) window.ShibuyaInteriors.hideLabels();

    // Face player toward NPC
    state.player.yaw = Math.atan2(npc.x - state.player.x, npc.z - state.player.z);

    const onDone = (aborted) => {
      // Cycle 20: talk heal is once per day per shop (street NPCs per
      // person), closing the free full-heal loop; affinity Lv.3+
      // raises it to 50% and Lv.4 also refills SP. Talking to a shop
      // NPC also feeds the representative's affinity (+2, daily cap).
      let healMsg = '';
      // Cycle 629: a deferral-aborted lesson never happened, so it
      // must not grant the daily talk heal/affinity; restore only.
      if (!aborted && Study && Study.addNpcAffinity) {
        const key = npc.shopId || ('street:' + npc.id);
        // Cycle 597: do not burn today's talk heal at full gauges.
        // The heal refills HP (SP too at Lv.4), so it is only wanted
        // when a gauge it would refill actually has room.
        const preAff = Study.getNpcAffinity ? Study.getNpcAffinity(key) : null;
        const healWanted = state.hp < state.maxHp
          || (!!preAff && preAff.level >= 4 && state.sp < state.maxSp);
        const aff = Study.addNpcAffinity(key, npc.shopId ? 2 : 0, { dailyTalk: true, healWanted });
        if (aff && aff.healAvailable) {
          state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * aff.healPct));
          if (aff.level >= 4) state.sp = state.maxSp;
          healMsg = ` · 대화 회복 HP ${Math.round(aff.healPct * 100)}%`;
        } else if (aff && aff.healDeferred) {
          healMsg = ' · 대화 회복은 필요할 때 받을 수 있어요 (오늘 기회 보존)';
        }
        if (aff && npc.shopId && aff.counted) {
          const rep = window.KotobaRpgData && window.KotobaRpgData.SHOP_REPS
            ? window.KotobaRpgData.SHOP_REPS[npc.shopId] : null;
          healMsg += ` · ${rep ? rep.name : '대표'} 호감도 +2 (Lv.${aff.level} ${aff.title}${aff.leveledUp ? ' 달성!' : ''})`;
          if (aff.leveledUp) Sound.levelUp();
        }
      } else if (!aborted) {
        state.hp = Math.min(state.maxHp, state.hp + Math.round(state.maxHp * 0.3));
      }
      if (healMsg) setTimeout(() => showToast(healMsg.replace(/^ · /, ''), 4200), 350);
      if (cameFromInterior) {
        state.mode = 'interior';
        if (window.ShibuyaInteriors) {
          window.ShibuyaInteriors.showLabels();
          window.ShibuyaInteriors.refreshIndoorCompletion(Study);
        }
        if (window.ShibuyaNpcs) window.ShibuyaNpcs.refreshCompletionStates(Study);
      } else if (returnMode && returnMode !== 'world' && getZoneDef(returnMode)) {
        state.mode = returnMode;
        if (returnZoneSys) {
          if (returnZoneSys.showLabels) returnZoneSys.showLabels();
          if (returnZoneSys.refreshCompletionStates) returnZoneSys.refreshCompletionStates(Study);
          const zDef = getZoneDef(returnMode);
          if (Study && Study.updateTownProgress && zDef && zDef.townId && returnZoneSys.getCompletedNpcCount) {
            Study.updateTownProgress(zDef.townId, {
              unlocked: true,
              visited: true,
              npcsMet: returnZoneSys.getCompletedNpcCount(Study)
            });
          }
        }
      } else {
        state.mode = 'world';
        updateNpcProgressHud();
      }
      hudLayer.classList.remove('hidden');
      updateHudBars();
    };

    // Cycle 629: deferred NPC lesson revalidates this conversation
    // and aborts without the talk heal.
    const npcLessonOpts = {
      questTown,
      onDeferAbort: () => onDone(true),
      isStillValid: () => state.mode === 'dialogue' && !!state.activeDlg
        && state.activeDlg.id === npc.id
    };
    const failLesson = () => {
      // Cycle 642: the lesson never opened, so restore without the
      // daily talk heal/affinity and kick a failed dataset retry.
      if (Study && Study.retryFailedData) {
        Study.retryFailedData().catch(() => {});
      }
      showToast('대화를 불러오지 못했어요. 다시 말을 걸어 주세요.', 3600);
      onDone(true);
    };
    const openLesson = () => {
      // Cycle 291: mode/HUD are already flipped to dialogue above, so
      // a throw inside the modal render froze the screen with no way
      // back. Any modal failure must restore the world via onDone.
      try {
        if (npc.customLesson) {
          window.KotobaUI.openKeigoModal(npc.customLesson, onDone, npcLessonOpts);
          return;
        }
        if (npc.type === 'keigo') {
          const baseLesson = Study.db.keigo.find((l) => l.id === npc.refId);
          if (baseLesson) {
            const lesson = (npc.speakerMap && typeof npc.speakerMap === 'object')
              ? {
                  ...baseLesson,
                  dialogue: (baseLesson.dialogue || []).map((ln) => ({
                    ...ln,
                    speaker: npc.speakerMap[ln.speaker] || ln.speaker
                  }))
                }
              : baseLesson;
            window.KotobaUI.openKeigoModal(lesson, onDone, npcLessonOpts);
            return;
          }
        } else if (npc.type === 'anime') {
          const quote = Study.db.animeQuotes.find((q) => q.id === npc.refId);
          if (quote) {
            window.KotobaUI.openAnimeModal(quote, onDone, npcLessonOpts);
            return;
          }
        }
      } catch (err) {
        console.error('NPC lesson modal failed', err);
      }
      failLesson();
    };
    // Lesson datasets are deferred (cycle 7); wait for the needed one
    // instead of silently ending the conversation.
    const need = npc.customLesson ? null : (npc.type === 'keigo' ? 'keigo' : npc.type === 'anime' ? 'anime' : null);
    if (need && Study.ensureData && !Study.isDataLoaded(need)) {
      showToast('회화 자료를 불러오는 중…');
      // Cycle 632: lessonOpenGate only revalidates on deferral
      // retries, so a lesson whose dataset finished loading after
      // the player left this conversation (or died) still popped
      // open. Revalidate here; stale context already transitioned,
      // so drop silently without onDone (no heal, no mode yank).
      Study.ensureData(need).then(() => {
        if (state.dead || !npcLessonOpts.isStillValid()) return;
        if (!Study.isDataLoaded(need)) { failLesson(); return; }
        openLesson();
      });
    } else {
      openLesson();
    }
  }

  function sitOnSeat(seat) {
    if (!seat) return;
    state.player.seated = seat;
    state.seatHealBudget = state.maxHp * 0.25;
    state.player.x = seat.x;
    state.player.z = seat.z;
    state.player.yaw = seat.yaw || 0;
    state.player.dashTimer = 0;
    Sound.ui();
    // Cycle 19: indoor seats count toward the regular stamp too.
    let regMsg = '';
    if (seat.indoor && state.activeShop && Study && Study.touchShopProp) {
      const reg = Study.touchShopProp(state.activeShop.id, 'seat');
      if (reg && reg.leveledUp) {
        spawnRegularVfx(regularVfxPlan(reg.level)); // cycle 485: applause in spawn
        regMsg = ` · ${state.activeShop.nameKo} 단골 Lv.${reg.level} 달성! +¥${reg.rewardYen.toLocaleString()}`;
      }
    }
    showToast(`${seat.label.replace('에 앉기', '')}에 앉아 쉬고 있어요… (이동 키 또는 Space로 일어나기)${timeChoice === 'auto' ? ' · 앉아 있으면 시간이 빨리 흘러요' : ''}${regMsg}`);
  }

  function standUpFromSeat() {
    if (!state.player.seated) return;
    const seat = state.player.seated;
    state.player.seated = null;
    const yaw = seat.yaw || state.player.yaw || 0;
    // Cycle 17 (P0): an indoor seat must resolve against interior
    // colliders, never the world map — indoor coordinates fed to
    // resolveWorldCollision could fling the player across the city.
    // seat.indoor is authoritative because NPC dialogue flips
    // state.mode to 'dialogue' before calling this.
    const indoor = seat.indoor || state.mode === 'interior'
      || (state.mode === 'dialogue' && state.prevMode === 'interior');
    let safe;
    if (indoor && window.ShibuyaInteriors) {
      let candX = seat.x + Math.sin(yaw) * 0.95;
      let candZ = seat.z + Math.cos(yaw) * 0.95;
      // Chair tucked at a counter/table: step back out instead of
      // standing up into the furniture.
      if (window.ShibuyaInteriors.isInteriorBlocked(candX, candZ)) {
        candX = seat.x - Math.sin(yaw) * 0.95;
        candZ = seat.z - Math.cos(yaw) * 0.95;
      }
      safe = window.ShibuyaInteriors.resolveInteriorCollision(candX, candZ, seat.x, seat.z);
    } else {
      safe = resolveWorldCollision(seat.x + Math.sin(yaw) * 0.95, seat.z + Math.cos(yaw) * 0.95);
    }
    state.player.x = safe.x;
    state.player.z = safe.z;
    hero.root.position.y = 0;
    hero.leftLeg.position.set(-0.2, 0.52, 0);
    hero.rightLeg.position.set(0.2, 0.52, 0);
    hero.leftLeg.rotation.x = 0;
    hero.rightLeg.rotation.x = 0;
  }

  // Cycle 59: central distance gate for label taps. World labels render
  // far away (NPC 34m, shop doors 44m, portals 38m, stamps 46m, dungeon
  // and interior labels anywhere on screen) but most tap handlers called
  // triggerInteract with no range check, so a visible label could be
  // executed from across the street/room (enter a shop, full-heal at the
  // campfire, descend a dungeon floor). Every triggerInteract caller is
  // a label tap or the nearest-interact button/key, so one gate here
  // covers all of them. Radius = nearest-button radius + tap slack.
  // Pure function (stub-tested): returns { ok } or
  // { ok:false, dist, radius, name, x, z, waypoint } — waypoint targets
  // get a GPS pin instead of executing (existing stamp-label UX).
  function interactGate(it, mode, px, pz) {
    if (!it) return { ok: false, silent: true };
    let x = null, z = null, radius = null, modes = null, name = null, waypoint = false;
    if (it.kind === 'onboarding_npc' || it.kind === 'stand_up') return { ok: true };
    if (it.kind === 'seat' && it.seat) {
      x = it.seat.x; z = it.seat.z; radius = 4.2; modes = ['world', 'interior']; name = it.seat.label;
    } else if (it.kind === 'street_prop' && it.prop) {
      x = it.prop.x; z = it.prop.z; radius = 4.6; modes = ['world']; name = it.prop.subLabel;
    } else if (it.kind === 'indoor_prop' && it.prop) {
      x = it.prop.x; z = it.prop.z; radius = 3.8; modes = ['interior']; name = it.prop.subLabel;
    } else if (it.kind === 'stamp_spot' && it.spot) {
      x = it.spot.x; z = it.spot.z;
      const out = it.spot.zone === 'outskirts';
      radius = out ? 6.0 : 9.0; modes = [out ? 'outskirts' : 'world'];
      name = `${it.spot.nameJa} 명소 도장`; waypoint = !out;
    } else if (it.kind === 'shop_door' && it.shop) {
      x = it.shop.doorX; z = it.shop.doorZ; radius = 7.2; modes = ['world'];
      name = it.shop.nameKo; waypoint = true;
    } else if (it.kind === 'shop_exit') {
      x = it.x; z = it.z; radius = 3.6; modes = ['interior']; name = '나가기';
    } else if (it.kind === 'village_shop_owner') {
      x = it.x; z = it.z; radius = 5.5; modes = ['interior']; name = it.name || '점주';
    } else if (it.kind === 'gather_node' && it.node) {
      x = it.node.curX !== undefined ? it.node.curX : it.node.homeX;
      z = it.node.curZ !== undefined ? it.node.curZ : it.node.homeZ;
      radius = 4.0; modes = ['outskirts']; name = it.subLabel;
    } else if (it.kind === 'outskirts_portal' && it.portal) {
      x = it.portal.x; z = it.portal.z; radius = (it.portal.r || 4.2) + 1.6;
      modes = ['outskirts']; name = it.portal.subLabel;
    } else if (it.kind === 'zone_portal' && it.portal) {
      x = it.portal.x; z = it.portal.z; radius = (it.portal.r || 4.2) + 1.6;
      name = it.portal.subLabel;
    } else if (it.kind === 'zone_npc' && it.npc) {
      x = it.npc.x; z = it.npc.z; radius = 6.0;
      name = it.npc.name;
    } else if (it.kind === 'zone_interact' && it.target) {
      x = it.target.x; z = it.target.z; radius = (it.target.r || 4.0) + 1.8;
      name = it.target.subLabel || it.subLabel;
    } else if (it.kind === 'dungeon_exit' || it.kind === 'dungeon_stairs_up') {
      x = it.x; z = it.z; radius = 4.4; modes = ['dungeon'];
      name = it.kind === 'dungeon_exit' ? '지상 입구 계단' : '위층 계단';
    } else if (it.kind === 'dungeon_ladder' || it.kind === 'dungeon_chest'
      || it.kind === 'dungeon_elevator' || it.kind === 'dungeon_heal'
      || it.kind === 'dungeon_event_shrine') {
      // Cycle 403 (user feedback): the shrine kind was missing here,
      // so it fell into the generic world-only branch below and every
      // shrine tap in a dungeon was silently rejected.
      x = it.x; z = it.z; radius = 4.6; modes = ['dungeon'];
      name = it.kind === 'dungeon_ladder' ? '다음 층 사다리'
        : it.kind === 'dungeon_chest' ? '보물상자'
        : it.kind === 'dungeon_elevator' ? '엘리베이터'
        : it.kind === 'dungeon_event_shrine' ? '언령 제단' : '휴식의 샘';
    } else if (it.refId && (it.type === 'keigo' || it.type === 'anime')) {
      x = it.x; z = it.z;
      const indoor = !!it.shopId;
      radius = indoor ? 5.0 : 8.0; modes = [indoor ? 'interior' : 'world'];
      name = it.name; waypoint = !indoor;
    } else if (typeof it.x === 'number' && typeof it.z === 'number') {
      // Special gates / quest board / billboard / dialogue spots.
      x = it.x; z = it.z; radius = 9.5; modes = ['world'];
      name = it.subLabel || it.marker; waypoint = true;
    }
    if (radius === null || typeof x !== 'number' || typeof z !== 'number') return { ok: true };
    if (modes && !modes.includes(mode)) return { ok: false, silent: true };
    const dist = Math.hypot(x - px, z - pz);
    if (dist <= radius) return { ok: true, dist, radius };
    return { ok: false, dist, radius, name, x, z, waypoint };
  }

  // Cycle 561: a !/? marker promises quest talk. If this shop's giver
  // has a ready/new request, talking to the giver opens that talk
  // first; with no pending request the giver keeps its lesson.
  // Cycle 564: only the designated giver NPC (isQuestGiver) is gated —
  // every other NPC in the shop keeps its lesson even while a quest
  // is pending at the giver.
  function questTalkFor(it) {
    if (!it || state.mode !== 'interior' || !state.activeShop) return null;
    if (!it.isQuestGiver) return null;
    if (!it.shopId || it.shopId !== state.activeShop.id) return null;
    const Rpg = window.KotobaRpg;
    if (!Rpg || !Rpg.getNpcQuests) return null;
    try {
      const nq = Rpg.getNpcQuests(it.shopId);
      if (nq && (nq.ready.length || nq.available.length)) {
        return { shop: state.activeShop, ready: nq.ready.length > 0 };
      }
    } catch (e) { /* quest talk is an entry point, never a blocker */ }
    return null;
  }

  function triggerInteract(it) {
    if (!it) return;
    // Cycle 628: label taps and lazy retries must not execute while
    // dead or on the title screen (campfire heal / shop entry /
    // dungeon descend firing under the death modal).
    if (state.dead || state.mode === 'title') return;
    const gate = interactGate(it, state.mode, state.player.x, state.player.z);
    if (!gate.ok) {
      if (gate.silent) return;
      Sound.ui();
      if (gate.waypoint && window.ShibuyaNpcs) {
        window.ShibuyaNpcs.setWaypoint({
          id: it.id || (it.kind || 'interact') + '_' + (gate.name || ''),
          x: gate.x, z: gate.z, name: gate.name || '목적지', zone: '시부야'
        });
        showToast(`GPS 설정: ${gate.name} (${Math.round(gate.dist)}m)`);
      } else {
        showToast(`조금 더 가까이 가세요 · ${gate.name || '대상'} (${Math.round(gate.dist)}m)`);
      }
      return;
    }
    if (it.kind === 'onboarding_npc') {
      Sound.ui();
      openOnboardingNpcDialogue();
      return;
    }
    if (it.kind === 'seat' && it.seat) {
      sitOnSeat(it.seat);
      return;
    }
    if (it.kind === 'stand_up') {
      standUpFromSeat();
      Sound.ui();
      return;
    }
    if (it.kind === 'street_prop' && it.prop) {
      if (ensureRpgThen(lazyRetryStillHere(() => triggerInteract(it)))) return;
      const prop = it.prop;
      const Rpg = window.KotobaRpg;
      if (prop.kind === 'vending') {
        Sound.ui();
        withUI(lazyRetryStillHere((ui) => ui.openVendingModal()));
      } else if (prop.kind === 'postbox') {
        const res = Rpg && Rpg.openPostboxLetter ? Rpg.openPostboxLetter() : null;
        if (res && !res.alreadyToday) spawnPostboxLetterVfx(res.letter, prop);
        else Sound.ui();
        showToast(res ? res.msg : '우체통이다. (郵便ポスト)', 4200);
        updateHudBars();
      } else if (prop.kind === 'bus') {
        Sound.ui();
        // Cycle 182: each touch teaches the next topic-pool word.
        const busWord = Rpg && Rpg.touchStreetProp ? Rpg.touchStreetProp('bus') : null;
        const busWordNote = busWord && busWord.added
          ? ` · 버스 단어 ${busWord.word}(${busWord.reading}) = ${busWord.meaning} 등록 (${busWord.collected}/${busWord.total})` : '';
        const rally = Rpg && Rpg.getStampRally ? Rpg.getStampRally(state.player) : null;
        const next = rally ? rally.nearestUncollected
          : (Rpg && Rpg.nextUnstampedSpot ? Rpg.nextUnstampedSpot('city', state.player) : null);
        if (next && window.ShibuyaNpcs) {
          window.ShibuyaNpcs.setWaypoint({ id: 'stamp_' + next.id, x: next.x, z: next.z, name: `${next.nameJa} 명소 도장`, zone: '시부야 관광' });
          const d = Math.round(Math.hypot(next.x - state.player.x, next.z - state.player.z));
          const cityCount = rally ? `${rally.city.collected}/${rally.city.total}` : `${Rpg.getStampCount()}`;
          showToast(`버스 시간표: 가장 가까운 미수집 명소는 ${next.nameJa} (${next.nameKo}) — GPS 설정 (${d}m) · 시부야 도장 ${cityCount}${busWordNote}`, 4600);
        } else if (rally && rally.nearestRevisit && window.ShibuyaNpcs) {
          const revisit = rally.nearestRevisit;
          window.ShibuyaNpcs.setWaypoint({ id: 'stamp_' + revisit.id, x: revisit.x, z: revisit.z, name: `${revisit.nameJa} 명소 도장`, zone: '시부야 관광' });
          showToast(`버스 시간표: 시부야 명소는 전부 수집했어요. 오늘 재방문 가능한 ${revisit.nameJa}로 GPS 설정 (${revisit.dist}m) · 재방문 사진 +¥30${busWordNote}`, 4600);
        } else if (rally && (rally.outskirts.missing || rally.outskirts.revisitAvailable)) {
          showToast(`버스 시간표: 시부야 명소 도장은 전부 모았어요! 요요기 숲길 명소 미수집 ${rally.outskirts.missing}곳 · 오늘 재방문 가능 ${rally.outskirts.revisitAvailable}곳${busWordNote}`, 4600);
        } else {
          showToast(`버스 시간표: 명소 도장을 전부 모았어요! 오늘 재방문 사진은 내일 다시 찍을 수 있어요.${busWordNote}`, 4200);
        }
      } else if (prop.kind === 'bike') {
        Sound.ui();
        const bikeWord = Rpg && Rpg.touchStreetProp ? Rpg.touchStreetProp('bike') : null;
        petJoyTimer = 1.1;
        spawnFloatingText(new THREE.Vector3(prop.x, 1.6, prop.z), 'リンリン♪', 'break');
        showToast(bikeWord && bikeWord.added
          ? `자전거 벨을 울렸다! リンリン♪ 새 단어 ${bikeWord.word}(${bikeWord.reading}) = ${bikeWord.meaning} 등록 (${bikeWord.collected}/${bikeWord.total})`
          : '자전거 벨을 울렸다! リンリン♪ (自転車 = 자전거)');
      } else if (prop.kind === 'planter') {
        Sound.ui();
        const flowerWord = Rpg && Rpg.touchStreetProp ? Rpg.touchStreetProp('planter') : null;
        const flowerNote = flowerWord && flowerWord.added
          ? ` 새 단어 ${flowerWord.word}(${flowerWord.reading}) = ${flowerWord.meaning} 등록 (${flowerWord.collected}/${flowerWord.total})` : ' (花 = 꽃)';
        if (Date.now() >= planterHealAt && state.hp < state.maxHp) {
          planterHealAt = Date.now() + 60000;
          healPlayer(5, 0);
          showToast(`꽃 향기를 맡으니 기분이 좋아졌다. HP +5${flowerNote}`);
        } else {
          showToast(`꽃이 예쁘게 피어 있다.${flowerNote}`);
        }
        updateHudBars();
      }
      return;
    }
    if (it.kind === 'indoor_prop' && it.prop) {
      // Cycle 19: board opens the menu-completion list, display opens
      // the 3-slot shelf (today / due / silhouette). Both count toward
      // the shop's regular-customer stamp (once per kind per day).
      const prop = it.prop;
      const shop = state.activeShop;
      if (!shop) return;
      const reg = Study && Study.touchShopProp ? Study.touchShopProp(shop.id, prop.kind) : null;
      if (reg && reg.leveledUp) {
        spawnRegularVfx(regularVfxPlan(reg.level)); // cycle 485: applause in spawn
        showToast(`${shop.nameKo} 단골 Lv.${reg.level} 달성! +¥${reg.rewardYen.toLocaleString()}`, 4600);
      } else {
        Sound.ui();
      }
      spawnFloatingText(new THREE.Vector3(prop.x, 2.0, prop.z), prop.kind === 'board' ? '読む' : '見る', 'break');
      if (prop.kind === 'board') {
        withUI(lazyRetryStillHere((ui) => { if (ui.openShopBoardModal) ui.openShopBoardModal(shop); }));
      } else if (prop.kind === 'display') {
        const night = currentTimeMode === 'night';
        withUI(lazyRetryStillHere((ui) => { if (ui.openShopDisplayModal) ui.openShopDisplayModal(shop, { night }); }));
      }
      updateHudBars();
      return;
    }
    if (it.kind === 'stamp_spot' && it.spot) {
      if (ensureRpgThen(lazyRetryStillHere(() => triggerInteract(it)))) return;
      const spot = it.spot;
      const Rpg = window.KotobaRpg;
      const res = Rpg && Rpg.collectStamp ? Rpg.collectStamp(spot) : null;
      spawnStampVfx(stampVfxPlan(res), spot);
      if (res && res.first) {
        spawnShockRing(new THREE.Vector3(state.player.x, 0.4, state.player.z), 0xe9b44c, 6.0);
        spawnHitParticles(spot.x, 1.6, spot.z, 0xd96c75, 22, 3.6);
        spawnFloatingText(new THREE.Vector3(spot.x, 3.0, spot.z), `写真 ${res.count}/${res.total}`, 'break');
        if (Sound.speakJP) Sound.speakJP(spot.nameJa, null, 2);
        // Outskirts landmark side effects (first visit only).
        if (spot.effect === 'heal') healPlayer(Math.round(state.maxHp * 0.4), state.maxSp);
        else if (spot.effect === 'sp') healPlayer(0, state.maxSp);
        else if (spot.effect === 'omamori' && Rpg.addItem) Rpg.addItem('omamori', 1);
        else if (spot.effect === 'stone' && Rpg.recordGather) Rpg.recordGather('kotodama_stone', 1);
      } else if (res && res.repeat && !res.alreadyToday) {
        spawnFloatingText(new THREE.Vector3(spot.x, 3.0, spot.z), '写真 +¥30', 'break');
      } else {
        Sound.ui();
      }
      showToast(res ? res.msg : `${spot.nameJa} (${spot.nameKo})`, 4600);
      refreshStampMarkers();
      updateHudBars();
      return;
    }
    if (it.kind === 'shop_door' && it.shop) {
      enterShop(it.shop);
      return;
    }
    if (it.shopId && it.kind !== 'village_shop_owner' && questTalkFor(it)) {
      Sound.ui();
      const shop = state.activeShop;
      withUI(lazyRetryStillHere((ui) => { if (ui.openNpcQuestModal) ui.openNpcQuestModal(shop); }));
      return;
    }
    if (it.kind === 'village_shop_owner') {
      // Cycle 456: talking to the village shop owner opens the shop
      // counter (same modal the street counter used to open).
      Sound.ui();
      if (Sound.speakJP) Sound.speakJP('いらっしゃいませ。ゆっくり見てください。', null, 2);
      const shop = state.activeShop;
      if (shop) withUI(lazyRetryStillHere((ui) => { if (ui.openShopDisplayModal) ui.openShopDisplayModal(shop, { shopOnly: true }); }));
      return;
    }
    if (it.kind === 'shop_exit') {
      exitShop();
      return;
    }
    if (it.kind === 'gather_node' && it.node && window.ShibuyaOutskirts) {
      window.ShibuyaOutskirts.gatherNode(it.node, {
        onGather: (item, nx, nz, qty, golden) => {
          spawnGoldenGatherVfx(golden, qty, nx, nz);
          spawnFloatingText(new THREE.Vector3(nx, 1.5, nz), qty > 0 ? `+${qty} ${item.nameJa}` : item.nameJa, 'break');
          showToast(qty === 0 ? `오늘 ${item.nameKo} 채집 보상은 다 받았어요. 내일 다시 와요.`
            : `${qty > 1 ? '황금 채집! ' : '채집 완료! '}${item.nameJa}(${item.reading}) = ${item.nameKo} ×${qty} (복습 덱 자동 등록)`);
          updateHudBars();
        }
      });
      return;
    }
    if (it.kind === 'outskirts_portal' && it.portal) {
      Sound.ui();
      if (it.portal.id === 'return_shibuya') returnToWorld();
      else if (it.portal.id === 'enter_harajuku') {
        enterZone('harajuku', { from: 'outskirts' });
      } else if (it.portal.id === 'enter_road_asakusa') {
        enterZone('road_asakusa', { from: 'outskirts', walkEntry: true });
      } else if (it.portal.id === 'enter_road_kaido') {
        enterZone('road_kaido', { from: 'outskirts', walkEntry: true });
      } else if (it.portal.id === 'enter_dungeon') {
        // Cycle 298: if any elevator floor beyond 1F is unlocked, show a
        // focused floor-choice modal so the player can ride directly down.
        // If none are unlocked yet, enter floor 1 directly (no extra friction).
        const unlocked = window.KotobaRpg && window.KotobaRpg.state
          ? window.KotobaRpg.state.unlockedElevators : [1];
        const plan = elevatorChoicePlan(unlocked, { fromInside: false });
        if (plan.shouldPromptOnEntrance) {
          openDungeonElevatorModal({ fromInside: false });
        } else {
          enterDungeon(1);
        }
      } else if (it.portal.id === 'outskirts_camp') {
        // Cycle 597: at full gauges say so instead of claiming a
        // 100% heal that restored nothing.
        if (state.hp >= state.maxHp && state.sp >= state.maxSp) {
          showToast('HP와 SP가 이미 가득해요. 모닥불 휴식은 필요할 때 하세요.');
        } else {
          spawnRestVfx('campfire', state.maxHp - state.hp, state.maxSp - state.sp);
          healPlayer(state.maxHp, state.maxSp);
          showToast('요요기 모닥불에서 휴식해 HP/SP가 100% 회복되었습니다!');
        }
      }
      return;
    }
    if (it.kind === 'dungeon_heal') {
      // Cycle 597: the rest-floor spring is once per floor visit;
      // touching it at full HP/SP must not consume it.
      if (state.hp >= state.maxHp && state.sp >= state.maxSp) {
        showToast('HP와 SP가 이미 가득해요. 휴식의 샘은 필요할 때 쓰세요.');
        return;
      }
      spawnRestVfx('spring', state.maxHp - state.hp, state.maxSp - state.sp);
      healPlayer(Math.round(state.maxHp * 0.5), state.maxSp);
      if (window.ShibuyaDungeon && window.ShibuyaDungeon.markHealUsed) window.ShibuyaDungeon.markHealUsed();
      spawnShockRing(new THREE.Vector3(state.player.x, 0.4, state.player.z), 0x8fc79b, 4.0);
      spawnHitParticles(state.player.x, 1.0, state.player.z, 0x8fc79b, 18, 3.2);
      showToast('휴식의 샘에서 HP 50% · SP 전량 회복!');
      return;
    }
    if (it.kind === 'dungeon_stairs_up') {
      // Cycle 424: adjacent-floor up stair; arrive beside the upper
      // floor's down stair (viaStairsUp spawn in dungeon-system).
      Sound.ui();
      const dId = it.dungeonId || state.dungeonId || 'shibuya';
      enterDungeon(Math.max(1, Number(it.targetFloor) || 1), { dungeonId: dId, viaStairsUp: true });
      return;
    }
    if (it.kind === 'dungeon_exit') {
      // Cycle 424: surface exit only from floor 1. Deep-floor return
      // is the elevator surface button or a return-charm item.
      if ((state.dungeonFloor || 1) > 1) {
        showToast('지상 귀환은 엘리베이터나 귀환의 부적을 사용하세요. 계단은 위층으로 이어져요.');
        return;
      }
      Sound.ui();
      if (state.dungeonId && state.dungeonId !== 'shibuya') returnFromDungeon();
      else enterOutskirts({ from: 'dungeon' });
      return;
    }
    if (it.kind === 'dungeon_ladder') {
      Sound.ui();
      const dId = it.dungeonId || state.dungeonId || 'shibuya';
      const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
        ? window.ShibuyaDungeon.getDungeonDef(dId) : null;
      const maxFl = (dDef && dDef.floorCount) || (dId === 'fushimi' ? 15 : 20);
      if (it.nextFloor > maxFl) {
        if (dId !== 'shibuya') {
          returnFromDungeon({
            dungeonId: dId,
            toast: (dDef && dDef.rewards && dDef.rewards.clearToast) || '축하합니다! 교토 후시미 지하 회랑 15층을 모두 제패했습니다!'
          });
        } else {
          // Cycle 349: METRO OVERLORD moved from the village gate into
          // the Shibuya dungeon — the 20F ladder now opens its boss
          // chamber instead of exiting (exit pad still leaves).
          enterBossMode();
        }
      } else {
        enterDungeon(it.nextFloor, { dungeonId: dId });
      }
      return;
    }
    if (it.kind === 'dungeon_chest') {
      Sound.ui();
      const dId = it.dungeonId || state.dungeonId || 'shibuya';
      const quizFloor = state.dungeonFloor || 1;
      // Cycle 608: a stale interact target (or a second queued quiz)
      // must not reopen a chest already claimed today.
      if (window.KotobaRpg && window.KotobaRpg.isChestClaimedToday
        && window.KotobaRpg.isChestClaimedToday(quizFloor, dId)) {
        showToast('오늘 이 층의 보물상자는 이미 열었습니다.');
        return;
      }
      withUI((ui) => ui.openDungeonQuizModal({
        title: it.special ? '특별 보물상자 봉인 해제' : '잠긴 보물상자 퀴즈',
        icon: 'gift',
        count: 1,
        // Cycle 610: a second queued quiz (cycle 604 deferral) must
        // not even open once the first success claimed the chest --
        // solving it only earned the already-opened toast.
        isStillValid: () => state.mode === 'dungeon'
          && (state.dungeonId || 'shibuya') === dId && (state.dungeonFloor || 1) === quizFloor
          && !(window.KotobaRpg && window.KotobaRpg.isChestClaimedToday
            && window.KotobaRpg.isChestClaimedToday(quizFloor, dId)),
        onSuccess: () => {
          const floor = window.ShibuyaDungeon ? window.ShibuyaDungeon.getFloor() : 1;
          // Cycle 608: claim before paying — a second queued chest
          // quiz (double-tap / deferred open) must not pay twice.
          const claimed = !window.KotobaRpg || !window.KotobaRpg.claimChest
            || window.KotobaRpg.claimChest(floor, dId);
          if (!claimed) { showToast('오늘 이 층의 보물상자는 이미 열었습니다.'); return; }
          if (window.ShibuyaDungeon) window.ShibuyaDungeon.markChestOpened();
          const dDef = window.ShibuyaDungeon && window.ShibuyaDungeon.getDungeonDef
            ? window.ShibuyaDungeon.getDungeonDef(dId) : null;
          const rew = (dDef && dDef.rewards) || {};
          const floorMult = window.ShibuyaDungeon && window.ShibuyaDungeon.getFarmMult
            ? window.ShibuyaDungeon.getFarmMult() : 1;
          // Cycle 662: a success after a failed attempt today
          // (answer revealed, question rerolled) pays decayed.
          const chestFails = window.KotobaRpg && window.KotobaRpg.dungeonQuizFailCount
            ? window.KotobaRpg.dungeonQuizFailCount('chest', floor, dId) : 0;
          const retryMult = window.KotobaRpg && window.KotobaRpg.dungeonQuizRetryMult
            ? window.KotobaRpg.dungeonQuizRetryMult(chestFails) : 1;
          const farmMult = Math.min(floorMult, retryMult);
          const chestMult = ((window.KotobaRpgData && window.KotobaRpgData.BALANCE
            && window.KotobaRpgData.BALANCE.CHEST_YEN_MULT) || 0.4) * farmMult;
          const rawChestYen = dId === 'shibuya'
            ? ((it.special ? 4500 : 1800) + floor * 250)
            : ((it.special ? (rew.specialChestBaseYen || 5000) : (rew.chestBaseYen || 2000)) + floor * (rew.chestFloorYen || 260));
          const yenBonus = Math.round(rawChestYen * chestMult);
          const mainItem = rew.chestItem || 'kotodama_stone';
          const bonusItem = rew.specialBonusItem || 'kaifuku_yaku';
          // Cycle 622: only chest yen decayed with farmMult; XP,
          // stamp and items paid in full on an exhausted floor.
          const scaled = window.KotobaRpg && window.KotobaRpg.scaleFloorReward
            ? window.KotobaRpg.scaleFloorReward({ xp: 25, stamps: 1 }, farmMult)
            : { xp: Math.round(25 * farmMult), stamps: farmMult >= 1 ? 1 : 0 };
          const itemPlan = window.KotobaRpg && window.KotobaRpg.chestItemPlan
            ? window.KotobaRpg.chestItemPlan(!!it.special, farmMult)
            : { mainQty: farmMult === 0 ? 0 : it.special ? 3 : 1, bonusQty: it.special && farmMult >= 1 ? 1 : 0 };
          if (Study) Study.awardReward({ xp: scaled.xp, stamps: scaled.stamps, yen: yenBonus });
          if (window.KotobaRpg) {
            if (itemPlan.mainQty > 0) window.KotobaRpg.recordGather(mainItem, itemPlan.mainQty);
            // Cycle 12: recovery potion only from special (boss/treasure) chests.
            if (itemPlan.bonusQty > 0) window.KotobaRpg.addItem(bonusItem, itemPlan.bonusQty);
            if (!window.KotobaRpg.claimChest && window.KotobaRpg.noteChestOpened) window.KotobaRpg.noteChestOpened(floor, dId);
          }
          const mainMeta = window.KotobaRpgData && window.KotobaRpgData.ITEMS[mainItem];
          const bonusMeta = window.KotobaRpgData && window.KotobaRpgData.ITEMS[bonusItem];
          if (Sound.chestOpen) Sound.chestOpen(!!it.special); else Sound.levelUp();
          showToast(farmMult === 0
            ? '보물상자 개봉! (오늘 이 층 보상은 다 받았어요)'
            : `보물상자 개봉! +¥${yenBonus.toLocaleString()}${itemPlan.mainQty > 0 ? ` · ${(mainMeta && mainMeta.nameJa) || '言霊石'}${itemPlan.bonusQty > 0 ? ` · ${(bonusMeta && bonusMeta.nameJa) || '回復薬'}` : ''} 획득!` : ''}${chestFails > 0 && floorMult >= 1 ? ' (재도전 성공이라 감쇠 보상예요. 전액 보상은 첫 시도 정답만 받아요.)' : ''}`);
          window.dispatchEvent(new CustomEvent('kotoba:dungeon-reward', {
            detail: { kind: 'chest', special: !!it.special }
          }));
          updateHudBars();
        },
        onFail: () => {
          if (window.KotobaRpg && window.KotobaRpg.noteDungeonQuizFail) {
            window.KotobaRpg.noteDungeonQuizFail('chest', quizFloor, dId); // cycle 662
          }
          showToast('상자 잠금이 풀리지 않았습니다. 다시 도전해 보세요! (재도전 성공 보상은 감쇠돼요)');
        }
      }));
      return;
    }
    if (it.kind === 'dungeon_event_shrine') {
      // Cycle 358 (G9): event-room shrine — one quiz for heal + yen,
      // once per floor per day. Claim before paying so a double-tap
      // or re-entry cannot double-pay.
      Sound.ui();
      const dId = it.dungeonId || state.dungeonId || 'shibuya';
      const quizFloor = state.dungeonFloor || 1;
      // Cycle 610: parity with the chest (cycle 608) -- a stale
      // target must not reopen today's claimed shrine, and a second
      // queued quiz must not open after the first success claims it.
      if (window.KotobaRpg && window.KotobaRpg.isEventShrineClaimedToday
        && window.KotobaRpg.isEventShrineClaimedToday(quizFloor, dId)) {
        showToast('오늘 이 층의 축복은 이미 받았습니다.');
        return;
      }
      withUI((ui) => ui.openDungeonQuizModal({
        title: '언령 제단 축복 퀴즈',
        icon: 'gift',
        count: 1,
        isStillValid: () => state.mode === 'dungeon'
          && (state.dungeonId || 'shibuya') === dId && (state.dungeonFloor || 1) === quizFloor
          && !(window.KotobaRpg && window.KotobaRpg.isEventShrineClaimedToday
            && window.KotobaRpg.isEventShrineClaimedToday(quizFloor, dId)),
        onSuccess: () => {
          const floor = window.ShibuyaDungeon ? window.ShibuyaDungeon.getFloor() : 1;
          const claimed = !window.KotobaRpg || !window.KotobaRpg.claimEventShrine
            || window.KotobaRpg.claimEventShrine(floor, dId);
          if (!claimed) { showToast('오늘 이 층의 축복은 이미 받았습니다.'); return; }
          if (window.ShibuyaDungeon && window.ShibuyaDungeon.markEventShrineUsed) window.ShibuyaDungeon.markEventShrineUsed();
          const floorMult = window.ShibuyaDungeon && window.ShibuyaDungeon.getFarmMult
            ? window.ShibuyaDungeon.getFarmMult() : 1;
          // Cycle 662: retry-after-fail success pays decayed
          // yen/XP; the heal itself stays (blessing, once/day).
          const shrineFails = window.KotobaRpg && window.KotobaRpg.dungeonQuizFailCount
            ? window.KotobaRpg.dungeonQuizFailCount('shrine', floor, dId) : 0;
          const retryMult = window.KotobaRpg && window.KotobaRpg.dungeonQuizRetryMult
            ? window.KotobaRpg.dungeonQuizRetryMult(shrineFails) : 1;
          const farmMult = Math.min(floorMult, retryMult);
          const rew = window.KotobaRpg && window.KotobaRpg.eventShrineReward
            ? window.KotobaRpg.eventShrineReward(floor, farmMult)
            : { yen: Math.round(720 * farmMult), xp: Math.round(15 * farmMult), healPct: 0.3 };
          healPlayer(Math.round(state.maxHp * rew.healPct), 0);
          if (Study) Study.awardReward({ xp: rew.xp, yen: rew.yen });
          Sound.levelUp();
          showToast(farmMult === 0
            ? '언령 제단 축복! HP 회복 (오늘 이 층 보상은 다 받았어요)'
            : `언령 제단 축복! HP 회복 · +¥${rew.yen.toLocaleString()}${shrineFails > 0 && floorMult >= 1 ? ' (재도전 성공이라 감쇠 보상예요. 전액 보상은 첫 시도 정답만 받아요.)' : ''}`);
          window.dispatchEvent(new CustomEvent('kotoba:dungeon-reward', {
            detail: { kind: 'shrine' }
          }));
          updateHudBars();
        },
        onFail: () => {
          if (window.KotobaRpg && window.KotobaRpg.noteDungeonQuizFail) {
            window.KotobaRpg.noteDungeonQuizFail('shrine', quizFloor, dId); // cycle 662
          }
          showToast('제단이 조용합니다. 다시 도전해 보세요! (재도전 성공 보상은 감쇠돼요)');
        }
      }));
      return;
    }
    if (it.kind === 'dungeon_elevator') {
      Sound.ui();
      const dId = it.dungeonId || state.dungeonId || 'shibuya';
      // Cycle 610: it.unlocked is a spawn-time snapshot. A queued
      // unlock quiz (cycle 604 deferral) or a stale target could
      // re-run the 3-question seal on an already-unlocked elevator
      // and re-toast the permanent unlock. Check live progress at
      // tap time and again when the deferred quiz would open.
      const elevatorLiveUnlocked = () => !!(window.KotobaRpg
        && window.KotobaRpg.getDungeonProgress
        && window.KotobaRpg.getDungeonProgress(dId).unlockedElevators.includes(it.floor));
      if (it.unlocked || elevatorLiveUnlocked()) {
        openDungeonElevatorModal({ fromInside: true, currentFloor: it.floor || state.dungeonFloor, dungeonId: dId });
      } else {
        withUI((ui) => ui.openDungeonQuizModal({
          title: `${it.floor}층 엘리베이터 봉인 해제 (3문제)`,
          icon: 'bolt',
          count: 3,
          isStillValid: () => state.mode === 'dungeon'
            && (state.dungeonId || 'shibuya') === dId && (state.dungeonFloor || 1) === (it.floor || 1)
            && !elevatorLiveUnlocked(),
          onSuccess: () => {
            const changed = window.KotobaRpg
              ? window.KotobaRpg.unlockElevator(it.floor, dId) : true;
            if (window.ShibuyaDungeon) window.ShibuyaDungeon.markElevatorUnlocked();
            if (!changed) { showToast('이미 해금된 엘리베이터예요.'); return; }
            spawnElevatorUnlockVfx(elevatorUnlockVfxPlan(dId, it.floor));
            showToast(`${it.floor}층 엘리베이터 영구 해금 완료! 이제 언제든 ${it.floor}층으로 직통 이동할 수 있습니다!`);
          },
          onFail: () => showToast('3문제 중 2문제 이상 맞히면 엘리베이터 봉인이 풀립니다. 다시 도전해 보세요!')
        }));
      }
      return;
    }
    if (it.kind === 'zone_portal' && it.portal) {
      Sound.ui();
      const target = it.portal.targetZone;
      const from = it.portal.from || state.mode;
      // Cycle 337: walking roads (incl. the Okinawa ferry boat) are
      // never blocked by ticket-quest unlocks — those gate fast
      // travel (station/airport triggers) only. Walking entry also
      // must not grant the fast-travel unlock (see enterZone).
      const walkEntry = String(from).startsWith('road_')
        || String(target).startsWith('road_');
      if (target === 'dungeon') {
        const dId = it.portal.dungeonId || 'shibuya';
        if (ensureRpgThen(lazyRetryStillHere(() => triggerInteract(it)), true)) return;
        const unlocked = window.KotobaRpg && window.KotobaRpg.getDungeonProgress
          ? window.KotobaRpg.getDungeonProgress(dId).unlockedElevators
          : (window.KotobaRpg && window.KotobaRpg.state ? window.KotobaRpg.state.unlockedElevators : [1]);
        const plan = elevatorChoicePlan(unlocked, { fromInside: false, dungeonId: dId, elevatorFloors: elevatorFloorsForDungeon(dId) });
        if (plan.shouldPromptOnEntrance) {
          openDungeonElevatorModal({ fromInside: false, dungeonId: dId });
        } else {
          enterDungeon(1, { dungeonId: dId });
        }
        return;
      }
      if (it.portal.flightTransition && target === 'osaka') {
        runTrainTransition('to_osaka_from_okinawa', () => enterZone('osaka', { from: 'okinawa', useDoorFade: false }));
      } else if (it.portal.flightTransition && target === 'okinawa') {
        runTrainTransition('to_okinawa_from_sapporo', () => enterZone('okinawa', { from: 'sapporo', useDoorFade: false }));
      } else if (it.portal.flightTransition && target === 'world' && from === 'sapporo') {
        runTrainTransition('to_shibuya_from_sapporo', () => returnToWorld({ from: 'sapporo', useDoorFade: false }));
      } else if (it.portal.flightTransition && target === 'world') {
        runTrainTransition('to_shibuya_from_okinawa', () => returnToWorld({ from: 'okinawa', useDoorFade: false }));
      } else if (it.portal.hankyuTransition && target === 'kyoto') {
        runTrainTransition('to_kyoto_from_osaka', () => enterZone('kyoto', { from: 'osaka', useDoorFade: false }));
      } else if (it.portal.shinkansenTransition && target === 'world' && from === 'osaka') {
        runTrainTransition('to_shibuya_from_osaka', () => returnToWorld({ from: 'osaka', useDoorFade: false }));
      } else if (it.portal.shinkansenTransition && target === 'world') {
        runTrainTransition('to_shibuya_from_kyoto', () => returnToWorld({ from, useDoorFade: false }));
      } else if (it.portal.trainTransition && target === 'world') {
        runTrainTransition('to_shibuya', () => returnToWorld({ from, useDoorFade: false }));
      } else if (target === 'outskirts') enterOutskirts({ from });
      else if (target === 'world') returnToWorld({ from });
      else if (target && it.portal.isBoat) {
        enterZone(target, { from, walkEntry: true, toast: '⛵ 페리를 타고 오키나와 해변 부두에 도착했어요!' });
      } else if (target) enterZone(target, { from, walkEntry });
      return;
    }
    if (it.kind === 'zone_npc' && it.npc) {
      interactWithNpc(it.npc);
      return;
    }
    if (it.kind === 'zone_interact' && it.target) {
      Sound.ui();
      if (typeof it.target.onInteract === 'function') {
        it.target.onInteract(it.target);
      }
      return;
    }
    if (it.refId && (it.type === 'keigo' || it.type === 'anime')) {
      interactWithNpc(it);
      return;
    }
    Sound.ui();
    if (it.action === 'rpg_hub') withUI(lazyRetryStillHere((ui) => ui.openRpgHubModal('quests')));
    else if (it.action === 'outskirts') enterOutskirts();
    else if (it.action === 'asakusa_station') triggerAsakusaStation();
    else if (it.action === 'kyoto_station') triggerKyotoStation();
    else if (it.action === 'purge') enterPurgeMode();
    else if (it.action === 'boss') { showToast('보스는 던전 안에 있어요. 시부야 지하 미궁 20층 보스방에서 도전하세요.', 4200); openDungeonElevatorModal({ fromInside: false }); }
    else openDialogue(it);
  }

  document.getElementById('btn-start-game').addEventListener('click', startGame);
  btnAttack.addEventListener('pointerdown', (e) => { e.stopPropagation(); performSlash(); });
  if (btnJump) btnJump.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); performJump(); });
  if (btnDash) btnDash.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); performDash(); });
  if (btnPetAtk) btnPetAtk.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); triggerPetCommandAttack(); });
  btnOugi.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); ougiLongPressed = false;
    ougiPressTimer = setTimeout(() => { ougiLongPressed = true; openOugiModal(); }, 550);
  });
  btnOugi.addEventListener('pointerup', (e) => {
    e.stopPropagation(); clearTimeout(ougiPressTimer);
    if (!ougiLongPressed) startOugiChant();
  });
  btnOugi.addEventListener('pointercancel', () => clearTimeout(ougiPressTimer));
  btnContext.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    e.preventDefault();
    if (state.nearestInteract) triggerInteract(state.nearestInteract);
  });
  btnExitMode.addEventListener('click', () => {
    if (state.mode === 'interior') exitShop();
    else if (state.mode === 'dungeon' && (state.dungeonFloor || 1) > 1) {
      // Cycle 732: the HUD exit teleported deep floors straight to
      // the surface, bypassing the elevator /
      // return-charm rule from cycle 424. Button is hidden there;
      // this guard covers a stale visible button too.
      showToast('지상 귀환은 엘리베이터나 귀환의 부적을 사용하세요. 계단은 위층으로 이어져요.');
    }
    else if (state.mode === 'dungeon' && state.dungeonId && state.dungeonId !== 'shibuya') returnFromDungeon();
    else if (state.mode === 'dungeon') enterOutskirts({ from: 'dungeon' });
    else {
      const def = getZoneDef(state.mode);
      if (def && def.exitTo) {
        if (def.exitTo.zone === 'outskirts') enterOutskirts({ from: def.exitTo.from || state.mode });
        else if (def.exitTo.zone === 'world' && def.id === 'asakusa') {
          runTrainTransition('to_shibuya', () => returnToWorld({ from: 'asakusa', useDoorFade: false }));
        } else if (def.exitTo.zone === 'world' && def.id === 'kyoto') {
          runTrainTransition('to_shibuya_from_kyoto', () => returnToWorld({ from: 'kyoto', useDoorFade: false }));
        } else if (def.exitTo.zone === 'kyoto' && def.id === 'osaka') {
          runTrainTransition('to_kyoto_from_osaka', () => enterZone('kyoto', { from: 'osaka', useDoorFade: false }));
        } else if (def.exitTo.zone === 'osaka' && def.id === 'okinawa') {
          runTrainTransition('to_osaka_from_okinawa', () => enterZone('osaka', { from: 'okinawa', useDoorFade: false }));
        } else if (def.exitTo.zone === 'okinawa' && def.id === 'sapporo') {
          runTrainTransition('to_okinawa_from_sapporo', () => enterZone('okinawa', { from: 'sapporo', useDoorFade: false }));
        } else if (def.exitTo.zone === 'world') returnToWorld({ from: def.exitTo.from || state.mode });
        else enterZone(def.exitTo.zone, { from: def.exitTo.from || state.mode });
      } else {
        returnToWorld();
      }
    }
  });
  // Cycle 723: the ougi modal opens mid long-press (679 guarded
  // the chips), but cancel / mode tabs had no guard -- releasing
  // the long-press finger could click cancel under it and close
  // the modal the player just opened, or flip the mode unchosen.
  const bindOugiGhostGuard = (btn) => {
    let armed = false;
    btn.addEventListener('pointerdown', () => {
      armed = choiceClickAllowed(ougiOpenedAt, performance.now(), 1, true);
    });
    return (e) => choiceClickAllowed(
      ougiOpenedAt, performance.now(), e ? e.detail : 0, armed);
  };
  const ougiCancelBtn = document.getElementById('btn-ougi-cancel');
  if (ougiCancelBtn) {
    const ghostGuard = bindOugiGhostGuard(ougiCancelBtn);
    ougiCancelBtn.addEventListener('click', (e) => {
      if (!ghostGuard(e)) return; // cycle 723
      ougiModal.classList.add('hidden');
    });
  }
  document.querySelectorAll('.ougi-mode-btn').forEach((btn) => {
    const ghostGuard = bindOugiGhostGuard(btn);
    btn.addEventListener('click', (e) => {
      if (!ghostGuard(e)) return; // cycle 723
      switchOugiTab(btn.dataset.ougiMode);
    });
  });
  const ougiWriteForm = document.getElementById('ougi-write-form');
  const ougiWriteInput = document.getElementById('ougi-write-input');
  const ougiWriteFeedback = document.getElementById('ougi-write-feedback');
  if (ougiWriteInput && Study) {
    // Cycle 199: rewriting value mid-composition cancels the IME;
    // filter on compositionend instead.
    let ougiComposing = false;
    const applyOugiFilter = () => {
      const cleaned = Study.filterRomajiInput(ougiWriteInput.value);
      if (cleaned !== ougiWriteInput.value) ougiWriteInput.value = cleaned;
    };
    ougiWriteInput.addEventListener('compositionstart', () => { ougiComposing = true; });
    ougiWriteInput.addEventListener('compositionend', () => { ougiComposing = false; applyOugiFilter(); });
    ougiWriteInput.addEventListener('input', (e) => {
      if (ougiComposing || e.isComposing) return;
      applyOugiFilter();
    });
    ougiWriteInput.addEventListener('keydown', (e) => {
      if (!e.shiftKey && window.KotobaImeEnterDecision && window.KotobaImeEnterDecision(e) === 'submit') {
        e.preventDefault();
        if (ougiWriteForm) ougiWriteForm.requestSubmit();
      }
    });
  }
  if (ougiWriteForm && Study) {
    ougiWriteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = ougiWriteInput ? ougiWriteInput.value.trim() : '';
      const res = Study.reviewJapaneseText('文章奥義', text);
      if (!res.valid) {
        if (ougiWriteFeedback) ougiWriteFeedback.innerHTML = `<div class="tutor-err">${Study.escapeHtml(res.overallComment)}</div>`;
        Sound.hit();
        return;
      }
      // Cycle 606: refuse before recording — a dead/non-combat
      // submit must not save the entry or claim any reward slot,
      // and the ougi pays the chant slot only (no diary slot).
      if (state.dead || !isOugiCombatMode(state.mode)) { ougiModal.classList.add('hidden'); return; }
      const mult = res.overallScore >= 85 ? 1.45 : res.overallScore >= 70 ? 1.15 : 0.85;
      Study.saveWritingEntry('文章奥義 작문', text, { skipReward: true });
      unleashOugiAttack(
        mult,
        `작문 오의 발동! (${res.overallScore}점, 배율 x${mult.toFixed(2)}) ${res.overallComment}`,
        res.improvedText
      );
    });
  }
  const btnDlgClose = document.getElementById('btn-dlg-close');
  if (btnDlgClose) btnDlgClose.addEventListener('click', closeDialogue);
  const btnDlgHint = document.getElementById('btn-dlg-hint');
  if (btnDlgHint) btnDlgHint.addEventListener('click', () => {
    const show = dlgHintText.classList.toggle('hidden') === false;
    btnDlgHint.textContent = show ? '힌트 접기' : '힌트 보기';
    btnDlgHint.setAttribute('aria-expanded', String(show));
  });
  document.getElementById('btn-dlg-audio').addEventListener('click', () => {
    if (state.activeDlg) Sound.playVoice(state.activeDlg.audio || null, state.activeDlg.tts, null, 0);
  });
  const btnItemSnack = document.getElementById('btn-item-snack');
  const btnItemPet = document.getElementById('btn-item-pet');

  function eatSnack() {
    // Cycle 628: same dead/title guard as useQuickPotion and
    // triggerPetFeed -- eating while dead consumed the onigiri and
    // healed a corpse under the death modal (also on lazy retry).
    if (state.dead || state.mode === 'title') return;
    if (hudConsumableRepeatBlocked()) return; // cycle 724
    // Cycle 674 (user feedback): a street cat in front of the player
    // gets the snack first -- cycle 596's full-gauge pet feeding
    // hijacked the cat interaction. The pet is fed only when no cat
    // is near; a recently fed cat just says it is full.
    // Cycle 675: cats live in Shibuya (mode 'world') only. Without
    // the mode guard, village/dungeon/interior coordinates that
    // happen to overlap a Shibuya cat spot fed an invisible cat
    // and hijacked the snack/heal button there.
    const nearCat = state.mode === 'world' && window.ShibuyaProps && window.ShibuyaProps.findNearestCat
      ? window.ShibuyaProps.findNearestCat(state.player.x, state.player.z, 4.5) : null;
    if (nearCat) {
      if (nearCat.cat.fedCd > 0) {
        showToast('고양이가 배부른지 골골거리며 쳐다봐요. 간식은 아껴 두세요!');
        return;
      }
      if (ensureRpgThen(eatSnack, false, 'hud-consumable')) return;
      const RpgCat = window.KotobaRpg;
      const catSnack = RpgCat && RpgCat.consumePetSnack ? RpgCat.consumePetSnack() : { ok: false };
      if (!catSnack.ok) {
        Sound.hit();
        showToast(catSnack.msg || '간식이 없어요. 약국에서 간식을 사 보세요!');
        return;
      }
      stampHudConsumable(); // cycle 724: snack spent
      const fed = window.ShibuyaProps.feedNearestCat(state.player.x, state.player.z, 4.5);
      if (!fed || !fed.ok) {
        // Cat wandered off / just fed between check and consume:
        // refund is not possible, so treat as a happy nibble.
        showToast('고양이가 배부른지 골골거리며 쳐다봐요.');
        return;
      }
      spawnShockRing(new THREE.Vector3(fed.x, 0.35, fed.z), 0xf6a5c0, 2.2);
      spawnFloatingText(new THREE.Vector3(fed.x, 1.2, fed.z), '♥ にゃ〜♪', 'break');
      showToast(`고양이에게 ${catSnack.item.nameJa}(${catSnack.item.nameKo})을(를) 줬어요. 고양이가 좋아해요!`);
      updateHudBars();
      return;
    }
    // Cycle 12: the HUD onigiri consumes a real inventory onigiri
    // (HP +45 / SP +60) instead of a free full heal.
    // Cycle 15: inventory lives in lazy rpg; not-loaded retries after
    // load instead of falsely reporting "no onigiri".
    if (state.hp >= state.maxHp && state.sp >= state.maxSp) {
      // Cycle 596 (user feedback): pressing the snack button in
      // front of the dog only said HP/SP are full and nothing
      // happened. Pet feeding has nothing to do with the player's
      // gauges, so a full-gauge snack press feeds the pet instead
      // (bond + ATK buff); the onigiri heal path is unchanged when
      // either gauge has room.
      triggerPetFeed();
      return;
    }
    if (ensureRpgThen(eatSnack, false, 'hud-consumable')) return;
    const Rpg = window.KotobaRpg;
    if (!Rpg || !Rpg.removeItem || !Rpg.removeItem('onigiri', 1)) {
      Sound.hit();
      showToast('주먹밥이 없습니다! 약국 상점에서 구매하거나 항아리에서 얻으세요.');
      return;
    }
    stampHudConsumable(); // cycle 724: onigiri spent
    const snackHealHp = Math.min(45, Math.max(0, state.maxHp - state.hp));
    const snackHealSp = Math.min(60, Math.max(0, state.maxSp - state.sp));
    const snackHealedPct = state.maxHp > 0 ? snackHealHp / state.maxHp : 0;
    healPlayer(45, 60);
    petJoyTimer = 1.1;
    window.dispatchEvent(new CustomEvent('kotoba:consumable-used', {
      detail: { healedPct: snackHealedPct, healSp: 60, buff: false }
    }));
    Sound.playItemVoice('onigiri', 'use', 'おにぎり、おいしい！');
    const left = Rpg.getItemCount ? Rpg.getItemCount('onigiri') : 0;
    showToast(`주먹밥을 먹었습니다.${snackHealHp ? ` HP +${snackHealHp}` : ''}${snackHealSp ? ` · SP +${snackHealSp}` : ''} (남은 주먹밥 ${left}개)`);
    updateHudBars();
  }
  if (btnItemSnack) {
    btnItemSnack.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      eatSnack();
    });
  }
  // Cycle 25: quick potion — cheapest owned heal consumable first
  // (buff items saved for last), usable mid-combat from HUD / H key.
  function getOwnedHealingList() {
    const Rpg = window.KotobaRpg;
    if (!Rpg) return [];
    if (Rpg.getFieldHealingItems) {
      return Rpg.getFieldHealingItems({ hp: state.hp, maxHp: state.maxHp, sp: state.sp, maxSp: state.maxSp });
    }
    if (!Rpg.getInventoryList) return [];
    return Rpg.getInventoryList('consumable')
      .filter((it) => (it.healHp || 0) > 0 && it.count > 0)
      .sort((a, b) => ((a.buffAtkPct || a.buffDropPct) ? 1 : 0) - ((b.buffAtkPct || b.buffDropPct) ? 1 : 0)
        || (a.price || 0) - (b.price || 0));
  }
  function pickQuickPotion() {
    // Cycle 591: quest-protected items are never auto-consumed --
    // sorting them last still ate the quest strawberries when they
    // were the only healing item owned.
    return getOwnedHealingList().find((it) => it.usable !== false && !it.questProtected) || null;
  }
  function useQuickPotion() {
    if (state.dead || state.mode === 'title') return;
    if (hudConsumableRepeatBlocked()) return; // cycle 724
    // Cycle 584: SP-only top-up is a real use (see canUseConsumable).
    if (state.hp >= state.maxHp && state.sp >= state.maxSp) { showToast('HP와 SP가 이미 가득해요.'); return; }
    if (ensureRpgThen(useQuickPotion, false, 'hud-consumable')) return;
    const pick = pickQuickPotion();
    if (!pick) {
      Sound.hit();
      const onlyProtected = getOwnedHealingList().some((it) => it.questProtected);
      showToast(onlyProtected
        ? '퀘스트에 필요한 아이템만 남아 있어요. 다른 회복 아이템을 사 두세요.'
        : '회복 아이템이 없습니다! 약국 상점이나 자판기에서 사 두세요.');
      return;
    }
    const res = window.KotobaRpg.useConsumable(pick.id, { hp: state.hp, maxHp: state.maxHp, sp: state.sp, maxSp: state.maxSp });
    if (!res || !res.ok) { showToast((res && res.msg) || '사용할 수 없습니다.'); return; }
    stampHudConsumable(); // cycle 724: potion spent
    healPlayer(res.healHp || 0, res.healSp || 0);
    window.dispatchEvent(new CustomEvent('kotoba:consumable-used', {
      detail: {
        healedPct: state.maxHp > 0 ? (res.healedHp || 0) / state.maxHp : 0,
        healSp: res.healSp || 0,
        buff: !!(res.item && (res.item.buffAtkPct || res.item.buffDropPct))
      }
    }));
    if (res.item) Sound.playItemVoice(res.item.id, 'use', res.item.reading || res.item.nameJa);
    showToast(res.msg);
    updateHudBars();
  }
  const btnItemPotion = document.getElementById('btn-item-potion');
  if (btnItemPotion) {
    btnItemPotion.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      useQuickPotion();
    });
  }
  const btnDeathRetry = document.getElementById('btn-death-retry');
  const btnDeathTown = document.getElementById('btn-death-town');
  if (btnDeathRetry) {
    btnDeathRetry.addEventListener('pointerdown', () => {
      deathRetryArmed = choiceClickAllowed(deathOpenedAt, performance.now(), 1, true);
    });
    btnDeathRetry.addEventListener('click', (e) => {
      if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathRetryArmed)) return;
      resolveDeath(true);
    });
  }
  if (btnDeathTown) {
    btnDeathTown.addEventListener('pointerdown', () => {
      deathTownArmed = choiceClickAllowed(deathOpenedAt, performance.now(), 1, true);
    });
    btnDeathTown.addEventListener('click', (e) => {
      if (!choiceClickAllowed(deathOpenedAt, performance.now(), e.detail, deathTownArmed)) return;
      resolveDeath(false);
    });
  }
  // --- COMPANION PET COMBAT, FEED & RECORDED STUDY VOICE SYSTEM ---
  function getPetCombatHooks() {
    return {
      findTarget: (maxRange) => {
        if (state.mode === 'outskirts' && window.ShibuyaOutskirts && window.ShibuyaOutskirts.findNearestMob) {
          const m = window.ShibuyaOutskirts.findNearestMob(petPos.x, petPos.z, maxRange);
          return m ? { mode: 'outskirts', mob: m, x: m.x, z: m.z } : null;
        }
        if (state.mode === 'dungeon' && window.ShibuyaDungeon && window.ShibuyaDungeon.findNearestMob) {
          const m = window.ShibuyaDungeon.findNearestMob(petPos.x, petPos.z, maxRange);
          return m ? { mode: 'dungeon', mob: m, x: m.x, z: m.z } : null;
        }
        if (state.mode === 'boss' && state.boss.hp > 0) {
          const d = Math.hypot(state.boss.x - petPos.x, state.boss.z - petPos.z);
          return d <= maxRange + 8 ? { mode: 'boss', x: state.boss.x, z: state.boss.z } : null;
        }
        if (state.mode === 'world' && state.enemies.length > 0) {
          let best = null, bestD = maxRange;
          for (const e of state.enemies) {
            const d = Math.hypot(e.x - petPos.x, e.z - petPos.z);
            if (d < bestD) { bestD = d; best = e; }
          }
          return best ? { mode: 'world', enemy: best, x: best.x, z: best.z } : null;
        }
        return null;
      },
      onHitTarget: (target, dmg, skill, isSpecial) => {
        Sound.slash();
        spawnShockRing(new THREE.Vector3(target.x, 0.85, target.z), skill.color, isSpecial ? 4.4 : 2.8);
        state.combo += 1;
        state.comboTimer = 4.0;
        state.ougi = Math.min(100, state.ougi + (isSpecial ? 14 : 6));
        if (skill.healHp > 0 && isSpecial && state.hp < state.maxHp) {
          healPlayer(skill.healHp, 10);
        }
        if (skill.bonusYen > 0 && isSpecial && Study) {
          // Cycle 623: lucky yen is capped per day (claimPetLuckyYen);
          // past the cap the hit still lands, it just mints nothing.
          const lucky = Study.claimPetLuckyYen
            ? Study.claimPetLuckyYen(skill.bonusYen)
            : { yen: skill.bonusYen };
          if (lucky.yen > 0) {
            Study.profile.yen += lucky.yen;
            Study.saveProfile();
            spawnFloatingText(new THREE.Vector3(petPos.x, 1.8, petPos.z), `+¥${lucky.yen}`, 'crit');
          }
        }

        // Cycle 330: pet hit/kill still registers mob/wisp words silently
        // into FSRS, but suppresses the #word-card popup during pet attack.
        petAttackImpactActive = true;
        wordCardQueue.length = 0;
        try {
          if (target.mode === 'outskirts' && window.ShibuyaOutskirts && window.ShibuyaOutskirts.applyPetDamage) {
            window.ShibuyaOutskirts.applyPetDamage(outskirtsGroup, target.mob, dmg, isSpecial ? skill.stunSec : 0, {
              onHit: (hx, hz, d, kind, lbl) => spawnFloatingText(new THREE.Vector3(hx, 2.0, hz), lbl, kind),
              onKill: (def, yenDrop, farmMult) => {
                if (Study) {
                  const xpGain = farmMult === 0 ? 0 : Math.max(1, Math.round(def.xp * (farmMult == null ? 1 : farmMult))); const r = Study.awardReward({ xp: xpGain, stamps: 0, yen: 0, purified: farmMult === 0 ? 0 : 1 });
                  handleStudyReward(r, `파트너가 ${def.nameJa}(${def.nameKo}) 처치! (+${xpGain} XP, ¥${yenDrop} 드롭)`, {
                    priority: 'normal', combat: true, kind: 'kill',
                    label: `${def.nameJa}(${def.nameKo})`, xp: xpGain, yen: yenDrop
                  });
                }
              }
            });
          } else if (target.mode === 'dungeon' && window.ShibuyaDungeon && window.ShibuyaDungeon.applyPetDamage) {
            window.ShibuyaDungeon.applyPetDamage(target.mob, dmg, isSpecial ? skill.stunSec : 0, {
              onHit: (hx, hz, d, kind, lbl) => spawnFloatingText(new THREE.Vector3(hx, 2.1, hz), lbl, kind),
              onKill: (def, yenDrop, farmMult) => handleDungeonKill(def, yenDrop, farmMult, '파트너가 '),
              onLadderFound: handleLadderFound,
              onBossDefeated: handleDungeonBossDefeated,
              onRoomClear: handleDungeonRoomClear
            });
          } else if (target.mode === 'boss') {
            state.boss.hp = Math.max(0, state.boss.hp - dmg);
            state.boss.stagger = Math.min(100, state.boss.stagger + (isSpecial ? 14 : 6));
            spawnFloatingText(new THREE.Vector3(state.boss.x, 3.0, state.boss.z), `${dmg}`, 'crit');
            checkBossStagger();
            updateBossHud();
            if (state.boss.hp <= 0) handleBossVictory();
          } else if (target.mode === 'world' && target.enemy) {
            target.enemy.hp -= dmg;
            target.enemy.hitFlash = 0.2;
            spawnFloatingText(new THREE.Vector3(target.enemy.x, 2.2, target.enemy.z), `${dmg}`, 'crit');
            if (target.enemy.hp <= 0) {
              if (target.enemy.model.group.parent) target.enemy.model.group.parent.remove(target.enemy.model.group);
              state.enemies = state.enemies.filter((x) => x !== target.enemy);
              handleWorldEnemyDefeated(target.enemy, '파트너가');
            }
          }
        } finally {
          petAttackImpactActive = false;
        }
        updateHudBars();
      },
      onPlayfulBurst: (fx, fz, skill) => {
        Sound.parryOk();
        spawnShockRing(new THREE.Vector3(fx, 0.5, fz), skill.color, 3.4);
        spawnFloatingText(new THREE.Vector3(fx, 1.5, fz), `${skill.nameJa}!`, 'break');
      }
    };
  }

  function closePetQuickMenu() {
    if (petQuickMenu) petQuickMenu.classList.add('hidden');
  }

  function togglePetQuickMenu() {
    if (!petQuickMenu) return;
    petQuickMenu.classList.toggle('hidden');
    if (!petQuickMenu.classList.contains('hidden')) {
      petJoyTimer = Math.max(petJoyTimer, 0.7);
      updatePetBondLabel();
      Sound.ui();
    }
  }

  function triggerPetCommandAttack() {
    // Cycle 631: same dead/title guard as triggerPetFeed -- a queued
    // lazy retry (or HUD tap) must not fire the pet under the death
    // modal or on the title screen.
    if (state.dead || state.mode === 'title') return;
    closePetQuickMenu();
    if (ensurePetThen(triggerPetCommandAttack, 'pet-attack')) return;
    if (!window.ShibuyaPet) return;
    const res = window.ShibuyaPet.commandAttack(petPos, state.player, getPetCombatHooks());
    if (!res.ok) {
      // Cycle 599: practice dash in flight is not a cooldown.
      showToast(res.busy
        ? '왕왕이가 대시 중이에요.'
        : `펫 스킬 쿨타임 중 (${Math.ceil(res.cooldown)}초)`);
      return;
    }
    petJoyTimer = 1.0;
    if (res.hasTarget) {
      showToast(`왕왕이 [${res.skill.nameKo}] 발동! (${res.dmg} DMG)`, 1300, {
        priority: 'normal', combat: true, kind: 'pet'
      });
    } else {
      showToast(`왕왕이가 [${res.skill.nameKo}] 연습 대시를 선보입니다!`, 1600, {
        priority: 'normal', combat: true, kind: 'pet'
      });
    }
  }

  function triggerPetFeed() {
    // Cycle 611: feeding is now reachable from the phone outfit tab;
    // never consume a snack while dead or on the title screen.
    if (state.dead || state.mode === 'title') return;
    closePetQuickMenu();
    if (hudConsumableRepeatBlocked()) return; // cycle 724
    if (ensurePetThen(triggerPetFeed, 'hud-consumable')) return;
    // Cycle 16: feeding now consumes one snack item from the bag, so
    // the RPG module (inventory) must be loaded too.
    if (ensureRpgThen(triggerPetFeed, true, 'hud-consumable')) return;
    if (!window.ShibuyaPet) return;
    // Cycle 613: don't burn a snack when the feed buff still has most
    // of its 90s left and bond is already maxed (extension-only waste).
    const bondInfo = Study && Study.getPetBond ? Study.getPetBond() : null;
    const feedDecision = window.ShibuyaPet.petFeedNoBenefitDecision
      ? window.ShibuyaPet.petFeedNoBenefitDecision(
        window.ShibuyaPet.getState().feedBuffTimer, bondInfo ? bondInfo.level : 1)
      : null;
    if (feedDecision && feedDecision.blocked) {
      Sound.hit();
      showToast(`간식 버프가 아직 ${feedDecision.remainingSec}초 남았고 유대도 최대예요. 간식은 아껴 두세요!`);
      return;
    }
    const Rpg = window.KotobaRpg;
    const snack = Rpg && Rpg.consumePetSnack ? Rpg.consumePetSnack() : { ok: false };
    if (!snack.ok) {
      Sound.hit();
      showToast(snack.msg || '간식이 없어요. 약국에서 간식을 사 보세요!');
      return;
    }
    stampHudConsumable(); // cycle 724: pet snack spent
    const bond = Study && Study.addPetBond ? Study.addPetBond(3, { kind: 'feed' }) : null;
    petJoyTimer = 1.6;
    if (petPos.y <= 0.05) petPos.vy = 6.5;
    window.ShibuyaPet.feedPet({
      onFeed: (line) => {
        spawnPetFeedVfx({ fed: true, price: snack.item.price });
        // Cycle 12: pet feeding keeps the ATK buff but no longer heals.
        spawnShockRing(new THREE.Vector3(petPos.x, 0.4, petPos.z), 0xe9b44c, 3.2);
        spawnFloatingText(new THREE.Vector3(petPos.x, 1.5, petPos.z), 'ATK +30% · ♥', 'break');
        showToast(`${snack.item.nameJa}(${snack.item.nameKo}) 급여 완료! 90초간 펫 공격력 +30% · 유대 +3pt (Lv.${bond ? bond.level : 1})${line ? ` (${line.ko})` : ''}`);
      }
    });
    updatePetBondLabel();
    updateHudBars();
  }

  function triggerPetStudyTalk() {
    if (state.dead || state.mode === 'title') return; // cycle 631
    closePetQuickMenu();
    if (ensurePetThen(triggerPetStudyTalk, 'pet-talk')) return;
    if (!window.ShibuyaPet) return;
    petJoyTimer = 1.1;
    const res = window.ShibuyaPet.talkStudy();
    if (res && res.line) {
      spawnShockRing(new THREE.Vector3(petPos.x, 0.35, petPos.z), 0x6fa8bd, 2.4);
      // Cycle 16: study talk grows the bond, capped at +3pt/day.
      const bond = Study && Study.addPetBond ? Study.addPetBond(1, { kind: 'talk' }) : null;
      if (bond && bond.gained > 0) {
        spawnFloatingText(new THREE.Vector3(petPos.x, 1.9, petPos.z), `♥ 유대 +${bond.gained}pt`, 'break');
      }
      updatePetBondLabel();
    }
  }

  // Direct tap/click on 3D pet opens the 1-tap pet action bar!
  const petRaycaster = new THREE.Raycaster();
  const petTapStart = { x: 0, y: 0, t: 0 };
  renderer.domElement.addEventListener('pointerdown', (e) => {
    petTapStart.x = e.clientX;
    petTapStart.y = e.clientY;
    petTapStart.t = performance.now();
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!shibaPet || !shibaPet.root.visible) return;
    if (state.mode === 'title' || state.mode === 'dialogue' || state.mode === 'purge') return;
    const moveD = Math.hypot(e.clientX - petTapStart.x, e.clientY - petTapStart.y);
    if (moveD > 10 || performance.now() - petTapStart.t > 360) return;
    const rect = renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    petRaycaster.setFromCamera(ndc, camera);
    const hits = petRaycaster.intersectObject(shibaPet.root, true);
    if (hits.length > 0) {
      togglePetQuickMenu();
    } else if (petQuickMenu && !petQuickMenu.classList.contains('hidden')) {
      closePetQuickMenu();
    }
  });

  if (btnItemPet) {
    btnItemPet.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      e.preventDefault();
      togglePetQuickMenu();
    });
  }
  const btnPetCmdAtk = document.getElementById('btn-pet-cmd-atk');
  const btnPetCmdFeed = document.getElementById('btn-pet-cmd-feed');
  const btnPetCmdTalk = document.getElementById('btn-pet-cmd-talk');
  const btnPetCmdWardrobe = document.getElementById('btn-pet-cmd-wardrobe');
  if (btnPetCmdAtk) btnPetCmdAtk.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); triggerPetCommandAttack(); });
  if (btnPetCmdFeed) btnPetCmdFeed.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); triggerPetFeed(); });
  if (btnPetCmdTalk) btnPetCmdTalk.addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); triggerPetStudyTalk(); });
  if (btnPetCmdWardrobe) btnPetCmdWardrobe.addEventListener('pointerdown', (e) => {
    e.stopPropagation(); e.preventDefault();
    closePetQuickMenu();
    Sound.ui();
    openPhone('shiba'); // wardrobe lives in the shiba phone tab (was a dead openWardrobeModal call)
  });
  const btnTime = document.getElementById('btn-time');
  if (btnTime) {
    btnTime.addEventListener('click', () => {
      // Cycle 18: auto -> day -> sunset -> night -> auto.
      const order = ['auto', 'day', 'sunset', 'night'];
      const next = order[(order.indexOf(timeChoice) + 1) % order.length];
      timeChoice = next;
      saveTimeChoice(next);
      timeElapsedInMode = 0;
      if (next !== 'auto') currentTimeMode = next;
      setTimeOfDay(currentTimeMode);
      Sound.ui();
      const labels = {
        auto: '시간 자동 순환: 낮 6분 → 노을 3분 → 밤 6분 (퀴즈·전투 중엔 멈춰요)',
        day: '봄날의 낮으로 고정 (시부야 타운)',
        sunset: '노을 지는 시부야로 고정',
        night: '시부야 밤거리로 고정'
      };
      showToast(labels[next], 4200);
    });
  }
  document.getElementById('btn-furigana').addEventListener('click', (e) => {
    const on = document.body.classList.toggle('furigana-on');
    e.currentTarget.classList.toggle('active', on);
    if (Study) { Study.profile.furiganaOn = on; Study.saveProfile(); }
  });
  const btnAudio = document.getElementById('btn-audio');
  if (btnAudio && Sound.isEnabled) btnAudio.classList.toggle('active', Sound.isEnabled());
  // First gesture anywhere (e.g. today's-words quiz on title) unlocks BGM.
  window.addEventListener('pointerdown', () => { if (Sound.startMusic) Sound.startMusic(); }, { once: true });
  btnAudio.addEventListener('click', (e) => {
    const on = Sound.toggle();
    e.currentTarget.classList.toggle('active', on);
  });
  // Controls settings panel (cycle 14): sensitivity + auto-align, persisted.
  const controlsPanel = document.getElementById('controls-panel');
  const btnControls = document.getElementById('btn-controls');
  const camSensInput = document.getElementById('cam-sens');
  const camSensVal = document.getElementById('cam-sens-val');
  const btnAutoAlign = document.getElementById('btn-auto-align');
  const btnInvertCamY = document.getElementById('btn-invert-cam-y');
  // Cycle 19 accessibility controls.
  const btnFontStep = document.getElementById('btn-font-step');
  const btnLefty = document.getElementById('btn-lefty');
  const btnTelePattern = document.getElementById('btn-tele-pattern');
  const btnReduceMotion = document.getElementById('btn-reduce-motion');
  const btnHaptics = document.getElementById('btn-haptics');
  const btnCombatAssist = document.getElementById('btn-combat-assist');
  const btnHudMode = document.getElementById('btn-hud-mode');
  const bgmVolInput = document.getElementById('bgm-vol');
  const bgmVolVal = document.getElementById('bgm-vol-val');
  const sfxVolInput = document.getElementById('sfx-vol');
  const voiceRateInput = document.getElementById('voice-rate');
  const voiceRateVal = document.getElementById('voice-rate-val');
  const sfxVolVal = document.getElementById('sfx-vol-val');
  const FONT_STEP_LABELS = ['보통', '크게', '아주 크게'];
  const COMBAT_ASSIST_LABELS = ['표준', '어시스트', '강한 어시스트'];
  const HUD_MODE_LABELS = ['자동 숨김', '항상 표시', '최소 표시'];
  function renderControlsSettings() {
    if (camSensInput) camSensInput.value = String(controlsSettings.camSens);
    if (camSensVal) camSensVal.textContent = controlsSettings.camSens.toFixed(1) + '×';
    if (btnAutoAlign) {
      btnAutoAlign.classList.toggle('active', controlsSettings.autoAlign);
      btnAutoAlign.textContent = '카메라 자동 정렬 ' + (controlsSettings.autoAlign ? '켜짐' : '꺼짐');
      btnAutoAlign.setAttribute('aria-pressed', String(controlsSettings.autoAlign));
    }
    if (btnInvertCamY) {
      btnInvertCamY.classList.toggle('active', !!controlsSettings.invertCamY);
      btnInvertCamY.textContent = '카메라 상하 반전 ' + (controlsSettings.invertCamY ? '켜짐' : '꺼짐');
      btnInvertCamY.setAttribute('aria-pressed', String(!!controlsSettings.invertCamY));
    }
    if (btnFontStep) {
      btnFontStep.textContent = '글자 크기: ' + FONT_STEP_LABELS[controlsSettings.fontStep];
      btnFontStep.classList.toggle('active', controlsSettings.fontStep > 0);
    }
    if (btnLefty) {
      btnLefty.textContent = '왼손 모드 ' + (controlsSettings.lefty ? '켜짐' : '꺼짐');
      btnLefty.classList.toggle('active', !!controlsSettings.lefty);
      btnLefty.setAttribute('aria-pressed', String(!!controlsSettings.lefty));
    }
    if (btnTelePattern) {
      btnTelePattern.textContent = '위험 예고 줄무늬 ' + (controlsSettings.telePattern ? '켜짐' : '꺼짐');
      btnTelePattern.classList.toggle('active', !!controlsSettings.telePattern);
      btnTelePattern.setAttribute('aria-pressed', String(!!controlsSettings.telePattern));
    }
    if (btnReduceMotion) {
      const reduced = isMotionReduced();
      const followsOs = controlsSettings.reduceMotion === null;
      btnReduceMotion.textContent = '모션 줄이기 ' + (reduced ? '켜짐' : '꺼짐') + (followsOs ? ' (기기 설정)' : '');
      btnReduceMotion.classList.toggle('active', reduced);
      btnReduceMotion.setAttribute('aria-pressed', String(reduced));
    }
    if (btnHaptics) {
      btnHaptics.textContent = '진동 ' + (controlsSettings.haptics ? '켜짐' : '꺼짐');
      btnHaptics.classList.toggle('active', !!controlsSettings.haptics);
      btnHaptics.setAttribute('aria-pressed', String(!!controlsSettings.haptics));
    }
    if (btnCombatAssist) {
      const level = controlsSettings.combatAssist;
      const profile = combatAssistProfile(level);
      btnCombatAssist.textContent = '전투 어시스트: ' + COMBAT_ASSIST_LABELS[level]
        + ' (받는 피해 ' + Math.round(profile.damageMult * 100) + '% · 패링 ' + profile.parryTime.toFixed(0) + '초)';
      btnCombatAssist.classList.toggle('active', level > 0);
      btnCombatAssist.setAttribute('aria-pressed', String(level > 0));
    }
    if (btnHudMode) {
      btnHudMode.textContent = '화면 표시: ' + HUD_MODE_LABELS[controlsSettings.hudMode];
      btnHudMode.classList.toggle('active', controlsSettings.hudMode !== 1);
      btnHudMode.setAttribute('aria-pressed', String(controlsSettings.hudMode !== 1));
    }
    if (Sound.getVolumes) {
      const v = Sound.getVolumes();
      if (bgmVolInput) bgmVolInput.value = String(v.bgm);
      if (bgmVolVal) bgmVolVal.textContent = Math.round(v.bgm * 100) + '%';
      if (sfxVolInput) sfxVolInput.value = String(v.sfx);
      if (sfxVolVal) sfxVolVal.textContent = Math.round(v.sfx * 100) + '%';
    }
    if (Sound.getVoiceRate) {
      const rate = Sound.getVoiceRate();
      if (voiceRateInput) voiceRateInput.value = String(rate);
      if (voiceRateVal) voiceRateVal.textContent = rate.toFixed(2) + '×';
    }
  }
  renderControlsSettings();
  applyAccessibilitySettings();
  if (btnControls && controlsPanel) {
    btnControls.addEventListener('click', (e) => {
      e.stopPropagation();
      controlsPanel.classList.toggle('hidden');
      if (!controlsPanel.classList.contains('hidden')
        && typeof renderSaveGuide === 'function') renderSaveGuide();
      Sound.ui();
    });
    document.addEventListener('pointerdown', (e) => {
      if (!controlsPanel.classList.contains('hidden')
        && !controlsPanel.contains(e.target) && e.target !== btnControls && !btnControls.contains(e.target)) {
        controlsPanel.classList.add('hidden');
      }
    });
  }
  if (camSensInput) {
    camSensInput.addEventListener('input', () => {
      controlsSettings.camSens = clampNum(parseFloat(camSensInput.value), 0.5, 2.0, 1.0);
      if (camSensVal) camSensVal.textContent = controlsSettings.camSens.toFixed(1) + '×';
      saveControlsSettings();
    });
  }
  if (btnAutoAlign) {
    btnAutoAlign.addEventListener('click', () => {
      controlsSettings.autoAlign = !controlsSettings.autoAlign;
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
    });
  }
  if (btnInvertCamY) {
    btnInvertCamY.addEventListener('click', () => {
      controlsSettings.invertCamY = !controlsSettings.invertCamY;
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
    });
  }
  if (btnFontStep) {
    btnFontStep.addEventListener('click', () => {
      controlsSettings.fontStep = (controlsSettings.fontStep + 1) % 3;
      applyAccessibilitySettings();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast('글자 크기: ' + FONT_STEP_LABELS[controlsSettings.fontStep]);
    });
  }
  if (btnLefty) {
    btnLefty.addEventListener('click', () => {
      controlsSettings.lefty = !controlsSettings.lefty;
      applyAccessibilitySettings();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast(controlsSettings.lefty ? '왼손 모드: 조이스틱이 오른쪽으로 이동했어요' : '왼손 모드 꺼짐');
    });
  }
  if (btnTelePattern) {
    btnTelePattern.addEventListener('click', () => {
      controlsSettings.telePattern = !controlsSettings.telePattern;
      applyAccessibilitySettings();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast(controlsSettings.telePattern ? '위험 예고에 줄무늬 패턴을 함께 표시해요' : '위험 예고 줄무늬 꺼짐');
    });
  }
  if (btnReduceMotion) {
    btnReduceMotion.addEventListener('click', () => {
      controlsSettings.reduceMotion = !isMotionReduced();
      applyAccessibilitySettings();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast(controlsSettings.reduceMotion
        ? '모션 줄이기: 화면 흔들림·시야각 변화·히트스톱을 껐어요'
        : '모션 줄이기 꺼짐');
    });
  }
  if (btnHaptics) {
    btnHaptics.addEventListener('click', () => {
      controlsSettings.haptics = !controlsSettings.haptics;
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      if (controlsSettings.haptics) haptic(15);
      showToast(controlsSettings.haptics ? '진동 켜짐' : '진동 꺼짐');
    });
  }
  if (btnCombatAssist) {
    btnCombatAssist.addEventListener('click', () => {
      controlsSettings.combatAssist = (controlsSettings.combatAssist + 1) % 3;
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      const level = controlsSettings.combatAssist;
      showToast(level === 0
        ? '전투 어시스트: 표준으로 돌아왔어요'
        : '전투 어시스트: ' + COMBAT_ASSIST_LABELS[level] + ' — 보상·업적은 그대로예요');
    });
  }
  if (btnHudMode) {
    btnHudMode.addEventListener('click', () => {
      controlsSettings.hudMode = (controlsSettings.hudMode + 1) % 3;
      wakeHudChrome();
      updateHudChrome();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast(controlsSettings.hudMode === 0
        ? '화면 표시: 자동 숨김 — 평화롭게 걸을 때 보조 화면이 옅어져요'
        : controlsSettings.hudMode === 1
          ? '화면 표시: 항상 표시'
          : '화면 표시: 최소 표시 — 필요할 때만 또렷해져요');
    });
  }
  if (bgmVolInput) {
    bgmVolInput.addEventListener('input', () => {
      if (Sound.setVolumes) Sound.setVolumes(parseFloat(bgmVolInput.value), undefined);
      if (bgmVolVal) bgmVolVal.textContent = Math.round(parseFloat(bgmVolInput.value) * 100) + '%';
    });
  }
  if (sfxVolInput) {
    sfxVolInput.addEventListener('input', () => {
      if (Sound.setVolumes) Sound.setVolumes(undefined, parseFloat(sfxVolInput.value));
      if (sfxVolVal) sfxVolVal.textContent = Math.round(parseFloat(sfxVolInput.value) * 100) + '%';
    });
    sfxVolInput.addEventListener('change', () => Sound.ui());
  }
  if (voiceRateInput) {
    voiceRateInput.addEventListener('input', () => {
      const rate = Sound.setVoiceRate
        ? Sound.setVoiceRate(parseFloat(voiceRateInput.value)) : 1;
      if (voiceRateVal) voiceRateVal.textContent = rate.toFixed(2) + '×';
    });
    voiceRateInput.addEventListener('change', () => Sound.ui());
  }
  // boot-loader.js loads after game.js, so KotobaLazy.version is
  // not ready yet here; fill once deferred scripts have all run.
  function fillAppVersion() {
    const appVersionLine = document.getElementById('app-version-line');
    if (appVersionLine) {
      appVersionLine.textContent = appVersionLabel(
        window.KotobaLazy && window.KotobaLazy.version);
    }
  }
  // Deferred scripts run with readyState 'interactive', before
  // DOMContentLoaded and before boot-loader.js (later in defer
  // order) defines KotobaLazy -- wait for the event unless the
  // document is already fully loaded.
  if (document.readyState === 'complete') {
    fillAppVersion();
  } else {
    document.addEventListener('DOMContentLoaded', fillAppVersion);
  }
  const btnControlsReset = document.getElementById('btn-controls-reset');
  if (btnControlsReset) {
    // Cycle 698: one tap wiped every control/accessibility setting
    // (lefty, reduce-motion, font, volumes, voice rate) with no
    // undo, from a plain "기본값으로" button. Arm first (정말
    // 기본값으로, 600ms dwell, 6s expiry), like cycles 686-697.
    let controlsResetArmedAt = 0;
    btnControlsReset.addEventListener('click', () => {
      if (!controlsResetArmedAt
        || performance.now() - controlsResetArmedAt > 6000) {
        controlsResetArmedAt = performance.now();
        btnControlsReset.textContent = '정말 기본값으로';
        Sound.ui();
        setTimeout(() => {
          if (controlsResetArmedAt
            && performance.now() - controlsResetArmedAt > 6000) {
            controlsResetArmedAt = 0;
            btnControlsReset.textContent = '기본값으로';
          }
        }, 6100);
        return;
      }
      if (!confirmTapAllowed(controlsResetArmedAt, performance.now())) return; // cycle 698
      controlsResetArmedAt = 0;
      btnControlsReset.textContent = '기본값으로';
      const def = normalizeControlsSettings(null);
      controlsSettings.camSens = def.camSens;
      controlsSettings.autoAlign = def.autoAlign;
      controlsSettings.camDist = def.camDist;
      controlsSettings.fontStep = def.fontStep;
      controlsSettings.lefty = def.lefty;
      controlsSettings.telePattern = def.telePattern;
      controlsSettings.reduceMotion = def.reduceMotion;
      controlsSettings.haptics = def.haptics;
      controlsSettings.combatAssist = def.combatAssist;
      controlsSettings.hudMode = def.hudMode;
      wakeHudChrome();
      updateHudChrome();
      if (Sound.setVolumes) Sound.setVolumes(1, 1);
      if (Sound.setVoiceRate) Sound.setVoiceRate(1);
      if (state.mode === 'world') state.cam.dist = def.camDist;
      applyAccessibilitySettings();
      renderControlsSettings();
      saveControlsSettings();
      Sound.ui();
      showToast('조작 설정을 기본값으로 되돌렸어요');
    });
  }

  // Cycle 22: save transfer. All progress lives only in localStorage;
  // export/import lets players survive device change or cache clear.
  const SAVE_PREFIX = 'kotoba_';
  const SAVE_MAX_BYTES = 2 * 1024 * 1024;
  // Cycle 52: import validation + snapshot restore. Validation used to
  // check only the envelope (app/kind/version, kotoba_ prefix, string
  // values), so a payload whose profile/rpg strings were corrupt JSON
  // -- or that carried arbitrary kotoba_* keys, including
  // kotoba_pre_import_v1 itself, overwriting the recovery snapshot --
  // passed and replaced a healthy save. Keys are now an allowlist of
  // every key the game actually writes (plus the two _bak mirrors),
  // JSON-valued keys must parse to plain objects, the core records
  // must carry plausible progress markers, and exportedAt must be a
  // real past date. Apply is a clean replace: allowlisted keys absent
  // from the payload are removed so an old export cannot mix with
  // newer local state.
  // Cycle 201: the allowlist froze before locale (183), multiplayer
  // (185/186), diary sharing (187) and the board (188) added their
  // own keys, so a device transfer silently lost the nickname,
  // multiplayer opt-in, blocked list (a blocked harasser came back),
  // language choice, and every delete token for shared diaries,
  // comments, board posts and answers -- and importing an old save
  // kept the target device's identity mixed into the imported
  // profile. Those keys now travel with the save (shape-validated
  // below); the report log stays behind on purpose (it holds other
  // players' chat text), as do the session snapshot and the
  // pre-import recovery snapshot.
  const SAVE_KEYS = [
    'kotoba_shibuya_profile_v1', 'kotoba_shibuya_profile_v1_bak',
    'kotoba_shibuya_rpg_v1', 'kotoba_shibuya_rpg_v1_bak',
    'kotoba_achievements_v1', 'kotoba_daily_words_v1',
    'kotoba_controls_v1', 'kotoba_onboarding_v1',
    'kotoba_pending_death_v1', 'kotoba_pwa_install_v1',
    'kotoba_volumes_v1', 'kotoba_sound_on',
    'kotoba_first_guide_shown', 'kotoba_time_v1',
    'kotoba-locale',
    'kotoba_mp_v1', 'kotoba_mp_id', 'kotoba_mp_blocked_v1',
    'kotoba_diary_shared_v1', 'kotoba_diary_comment_tokens_v1',
    'kotoba_diary_author_secret_v1', 'kotoba_diary_liked_v1',
    'kotoba_board_post_tokens_v1', 'kotoba_board_answer_tokens_v1',
    'kotoba_board_helped_v1', 'kotoba_ema_tokens_v1',
    'kotoba_ema_nick_v1'
  ];
  // Community identity keys: replaced as one set when a payload
  // carries any substantive part of them, preserved when a legacy
  // (pre-201) payload carries none, so rolling back to an old
  // export on the same device does not wipe the blocked list or
  // delete tokens created since. Cycle 627: the ema nickname
  // (kotoba_ema_nick_v1, the fallback shown when no multiplayer
  // nickname is set) joins too -- it was the last identity key
  // missing from the allowlist, so a transfer reset it to the
  // default. Cycle 593: ema (shared wish plaque)
  // delete tokens joined the identity set -- they were added in cycle
  // 306, after the cycle 201 allowlist, so a device transfer silently
  // lost the ability to delete your own ema. The ema rate-limit state
  // stays device-local on purpose (importing must not reset it).
  // kotoba_mp_id alone does not count
  // as substantive -- every fresh install auto-creates one.
  const SAVE_IDENTITY_KEYS = [
    'kotoba_mp_v1', 'kotoba_mp_id', 'kotoba_mp_blocked_v1',
    'kotoba_diary_shared_v1', 'kotoba_diary_comment_tokens_v1',
    'kotoba_diary_author_secret_v1', 'kotoba_diary_liked_v1',
    'kotoba_board_post_tokens_v1', 'kotoba_board_answer_tokens_v1',
    'kotoba_board_helped_v1', 'kotoba_ema_tokens_v1',
    'kotoba_ema_nick_v1'
  ];
  const SAVE_ARRAY_KEYS = new Set([
    'kotoba_mp_blocked_v1', 'kotoba_diary_liked_v1', 'kotoba_board_helped_v1'
  ]);
  const SAVE_PLAIN_PATTERNS = {
    kotoba_mp_id: /^g-[a-z0-9-]{4,64}$/,
    kotoba_diary_author_secret_v1: /^[0-9a-f]{32,128}$/i,
    // Cycle 627: plain-string ema nickname. The writer sanitizes
    // markup/control/bidi and clamps to 12 graphemes; 96 code units
    // leaves room for multi-unit emoji graphemes. Read-back
    // sanitizes again, so this only rejects tampered payloads.
    kotoba_ema_nick_v1: /^[^\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff<>&"'`\\]{1,96}$/
  };
  const SAVE_JSON_KEYS = new Set(SAVE_KEYS.filter((k) =>
    k !== 'kotoba_sound_on' && k !== 'kotoba_first_guide_shown'
    && k !== 'kotoba_time_v1' && k !== 'kotoba-locale'
    && !SAVE_ARRAY_KEYS.has(k) && !SAVE_PLAIN_PATTERNS[k]));
  // Cycle 67: exports exclude the *_bak mirrors. They doubled the
  // payload, so a large deck (1,200+ cards) produced an export its
  // own 2MB import cap rejected. Import still accepts _bak from
  // older exports (SAVE_KEYS allowlist), and the clean-replace apply
  // drops stale local mirrors the payload does not carry.
  const SAVE_EXPORT_KEYS = SAVE_KEYS.filter((k) => !k.endsWith('_bak'));
  const SAVE_PLAIN_VALUES = {
    kotoba_sound_on: ['0', '1'],
    kotoba_first_guide_shown: ['1'],
    kotoba_time_v1: ['auto', 'day', 'sunset', 'night'],
    'kotoba-locale': ['ko', 'en']
  };
  function isPlainSaveObject(v) {
    return !!v && typeof v === 'object' && !Array.isArray(v);
  }
  function parseSaveJson(text) {
    try { const v = JSON.parse(text); return isPlainSaveObject(v) ? v : null; }
    catch (e) { return null; }
  }
  // Cycle 201: shape checks for the community identity keys. A
  // tampered payload must not smuggle arbitrary values into the
  // blocked list or token maps (they are read back as delete
  // credentials), so every entry is checked against the shape the
  // owning module actually writes.
  function isSaveUuid(s) {
    return typeof s === 'string' &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
  }
  function isSaveToken(s) {
    return typeof s === 'string' && /^[0-9a-f]{32,128}$/i.test(s);
  }
  function isSaveTokenMap(v) {
    if (!isPlainSaveObject(v)) return false;
    const keys = Object.keys(v);
    return keys.length <= 10000
      && keys.every((k) => isSaveUuid(k) && isSaveToken(v[k]));
  }
  function isSaveUuidList(v) {
    return Array.isArray(v) && v.length <= 1000 && v.every(isSaveUuid);
  }
  function validateSaveIdentityShapes(parsed) {
    const mp = parsed.kotoba_mp_v1;
    if (mp !== undefined && (!isPlainSaveObject(mp)
      || (mp.enabled !== undefined && typeof mp.enabled !== 'boolean')
      || (mp.nick !== undefined
        && (typeof mp.nick !== 'string' || mp.nick.length > 24)))) return false;
    const blocked = parsed.kotoba_mp_blocked_v1;
    if (blocked !== undefined) {
      const badEntry = (b) => !isPlainSaveObject(b)
        || typeof b.id !== 'string' || b.id.length < 1 || b.id.length > 64
        || (b.nick !== undefined
          && (typeof b.nick !== 'string' || b.nick.length > 24));
      if (!Array.isArray(blocked) || blocked.length > 2000
        || blocked.some(badEntry)) return false;
    }
    const shared = parsed.kotoba_diary_shared_v1;
    if (shared !== undefined) {
      if (!isPlainSaveObject(shared)) return false;
      const keys = Object.keys(shared);
      if (keys.length > 10000 || !keys.every((k) => k.length <= 128
        && isPlainSaveObject(shared[k])
        && isSaveUuid(shared[k].diaryId)
        && isSaveToken(shared[k].token))) return false;
    }
    for (const k of ['kotoba_diary_comment_tokens_v1',
      'kotoba_board_post_tokens_v1', 'kotoba_board_answer_tokens_v1',
      'kotoba_ema_tokens_v1']) {
      if (parsed[k] !== undefined && !isSaveTokenMap(parsed[k])) return false;
    }
    for (const k of ['kotoba_diary_liked_v1', 'kotoba_board_helped_v1']) {
      if (parsed[k] !== undefined && !isSaveUuidList(parsed[k])) return false;
    }
    return true;
  }
  function collectSaveData() {
    // Cycle 43: writes are debounced; flush so the export (and the
    // pre-import snapshot) contains the latest progress, not the
    // state as of up to 400ms ago.
    if (Study && Study.flushSaveProfile) Study.flushSaveProfile();
    if (window.KotobaRpg && window.KotobaRpg.flushSave) window.KotobaRpg.flushSave();
    const data = {};
    for (const k of SAVE_EXPORT_KEYS) {
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    }
    return { app: 'shibuya-kotoba', kind: 'save', version: 1, exportedAt: new Date().toISOString(), data };
  }
  function validateSavePayload(obj) {
    if (!isPlainSaveObject(obj)) return null;
    if (obj.app !== 'shibuya-kotoba' || obj.kind !== 'save' || obj.version !== 1) return null;
    if (!isPlainSaveObject(obj.data)) return null;
    if (obj.exportedAt !== undefined) {
      const t = Date.parse(obj.exportedAt);
      if (!Number.isFinite(t) || t > Date.now() + 24 * 60 * 60 * 1000) return null;
    }
    const keys = Object.keys(obj.data);
    if (!keys.length || keys.length > SAVE_KEYS.length) return null;
    let total = 0;
    const parsed = {};
    for (const k of keys) {
      if (SAVE_KEYS.indexOf(k) === -1) return null;
      if (typeof obj.data[k] !== 'string') return null;
      total += k.length + obj.data[k].length;
      if (total > SAVE_MAX_BYTES) return null;
      if (SAVE_JSON_KEYS.has(k)) {
        parsed[k] = parseSaveJson(obj.data[k]);
        if (!parsed[k]) return null;
      } else if (SAVE_ARRAY_KEYS.has(k)) {
        try { parsed[k] = JSON.parse(obj.data[k]); } catch (e) { return null; }
        if (!Array.isArray(parsed[k])) return null;
      } else if (SAVE_PLAIN_PATTERNS[k]) {
        if (!SAVE_PLAIN_PATTERNS[k].test(obj.data[k])) return null;
      } else if (SAVE_PLAIN_VALUES[k].indexOf(obj.data[k]) === -1) return null;
    }
    if (!validateSaveIdentityShapes(parsed)) return null;
    // Must contain at least one core progress record, not just settings,
    // and that record must look like progress, not an empty object.
    const profile = parsed.kotoba_shibuya_profile_v1;
    const rpg = parsed.kotoba_shibuya_rpg_v1;
    if (!profile && !rpg) return null;
    if (profile) {
      const markers = [
        isPlainSaveObject(profile.fsrsDeck),
        typeof profile.xp === 'number' && Number.isFinite(profile.xp),
        typeof profile.level === 'number' && Number.isFinite(profile.level),
        isPlainSaveObject(profile.completed)
      ].filter(Boolean).length;
      if (markers < 2) return null;
      if (profile.fsrsDeck !== undefined && !isPlainSaveObject(profile.fsrsDeck)) return null;
    }
    if (rpg) {
      const markers = [
        isPlainSaveObject(rpg.inventory),
        Array.isArray(rpg.completedQuests),
        typeof rpg.maxFloorReached === 'number' && Number.isFinite(rpg.maxFloorReached),
        Array.isArray(rpg.ownedWeapons)
      ].filter(Boolean).length;
      if (markers < 2) return null;
    }
    return obj;
  }
  function summarizeSavePayload(payload) {
    const data = (payload && payload.data) || {};
    const profile = data.kotoba_shibuya_profile_v1
      ? parseSaveJson(data.kotoba_shibuya_profile_v1) : null;
    const rpg = data.kotoba_shibuya_rpg_v1
      ? parseSaveJson(data.kotoba_shibuya_rpg_v1) : null;
    const parts = [];
    const when = payload && payload.exportedAt
      ? String(payload.exportedAt).slice(0, 10) : '날짜 미상';
    parts.push(when + ' 저장');
    if (profile && typeof profile.level === 'number') parts.push('Lv.' + profile.level);
    if (profile && isPlainSaveObject(profile.fsrsDeck)) {
      parts.push('복습 카드 ' + Object.keys(profile.fsrsDeck).length + '장');
    }
    if (rpg && Array.isArray(rpg.completedQuests)) {
      parts.push('완료 퀘스트 ' + rpg.completedQuests.length + '개');
    }
    parts.push(Object.keys(data).length + '개 항목');
    return parts.join(' · ');
  }
  function getPreImportSnapshot() {
    let raw = null;
    try { raw = localStorage.getItem('kotoba_pre_import_v1'); } catch (e) { return null; }
    if (!raw) return null;
    let obj = null;
    try { obj = JSON.parse(raw); } catch (e) { return null; }
    return validateSavePayload(obj);
  }
  // Cycle 152: save-data guide. The save section showed four buttons
  // and one hint line, so what an export contains (12 allowlisted
  // items), what it excludes (session position, _bak mirrors), the
  // two-step import with its restorable snapshot, multi-tab merge,
  // and the 2MB import cap were all invisible until something went
  // wrong. Pure read model over the collected payload + snapshot.
  function buildSaveGuide(payload, snapshot, backup, persistence) {
    const data = (payload && payload.data && typeof payload.data === 'object')
      ? payload.data : {};
    const keys = Object.keys(data).filter((k) => typeof data[k] === 'string');
    const bytes = keys.reduce((sum, k) => sum + k.length + data[k].length, 0);
    const hasSnapshot = !!(snapshot && snapshot.data
      && Object.keys(snapshot.data).length);
    const kb = Math.max(0.1, Math.round(bytes / 102.4) / 10);
    return {
      items: keys.length,
      maxItems: SAVE_EXPORT_KEYS.length,
      bytes,
      hasSnapshot,
      summary: `내보낼 기록 ${keys.length}개 항목 · 약 ${kb}KB · 복원 지점 ${hasSnapshot ? '있음' : '없음'}`,
      rows: [
        { label: '들어가는 것', note: `학습 프로필·복습 카드·퀘스트·업적·오늘의 단어·설정·언어·닉네임·차단 목록·공유 일기/게시판 삭제 권한 등 최대 ${SAVE_EXPORT_KEYS.length}개 항목이 파일/코드에 담겨요. 삭제 권한이 들어 있어 남에게 공유하지 마세요.` },
        { label: '안 들어가는 것', note: '지금 위치·구역 같은 세션 상태, 내부 백업 미러, 신고 기록은 빠져요. 가져온 기기에서는 시작 지점에서 시작해요.' },
        { label: '가져오기', note: '파일/코드를 먼저 검증하고, 같은 버튼을 한 번 더 눌러야 현재 기록을 덮어써요. 가져오기 전 기록은 복원 지점으로 남아요.' },
        { label: '복원', note: '복원하면 지금 기록이 새 복원 지점이 돼서, 마음이 바뀌면 다시 되돌릴 수 있어요.' },
        { label: '마지막 백업', note: backup && backup.state === 'fresh'
          ? `마지막으로 내보낸 지 ${backup.days}일 됐어요. 30일이 지나면 다시 알려드려요.`
          : backup && backup.state === 'stale'
            ? `마지막으로 내보낸 지 ${backup.days}일 지났어요. 지금 파일이나 코드로 백업해 두세요.`
            : '아직 내보낸 적이 없어요. 브라우저 사이트 데이터를 지우면 기록이 사라지니 파일이나 코드로 백업해 두세요.' },
        { label: '저장 보호', note: persistence && persistence.state === 'protected'
          ? '브라우저가 이 기기 기록을 저장 공간이 부족해도 지우지 않기로 했어요.'
          : persistence && persistence.state === 'unprotected'
            ? '브라우저가 저장 공간이 부족하면 기록을 지울 수 있어요. 앱으로 설치하거나 파일이나 코드로 백업해 두세요.'
            : '이 브라우저는 저장 보호 상태를 알려주지 않아요. 파일이나 코드로 백업해 두세요.' },
        { label: '자동 저장', note: '진행은 이 기기에 자동 저장되고 다른 탭에서 플레이한 기록과 병합돼요. 브라우저 사이트 데이터를 지우면 사라지니 기기를 바꾸기 전에 내보내 두세요.' },
        { label: '크기 제한', note: `${Math.round(SAVE_MAX_BYTES / 1024 / 1024)}MB를 넘는 파일은 가져올 수 없어요. 지금 기록은 약 ${kb}KB예요.` },
      ],
    };
  }
  // Cycle 286: device-local backup meta. Deliberately NOT in
  // SAVE_KEYS: an imported save must not claim this device was
  // backed up, and the reminder throttle is this device's alone.
  const BACKUP_META_KEY = 'kotoba_last_export_v1';
  function readBackupMeta() {
    try {
      const obj = JSON.parse(localStorage.getItem(BACKUP_META_KEY) || 'null');
      if (obj && typeof obj === 'object') {
        return { exportAt: Number(obj.exportAt) || 0, remindedAt: Number(obj.remindedAt) || 0 };
      }
    } catch (e) { /* corrupt meta reads as never exported */ }
    return { exportAt: 0, remindedAt: 0 };
  }
  function writeBackupMeta(meta) {
    try { localStorage.setItem(BACKUP_META_KEY, JSON.stringify(meta)); } catch (e) { /* reminder is best-effort */ }
  }
  function backupProgressWorthSaving() {
    const prof = Study && Study.profile ? Study.profile : null;
    if (!prof) return false;
    const log = Array.isArray(prof.reviewLog) ? prof.reviewLog.length : 0;
    return log >= 10 || (Number(prof.streakDays) || 0) >= 3;
  }
  function currentBackupDecision() {
    return backupReminderDecision(readBackupMeta().exportAt, Date.now(), backupProgressWorthSaving());
  }
  function recordSaveExport() {
    const meta = readBackupMeta();
    meta.exportAt = Date.now();
    writeBackupMeta(meta);
    renderSaveGuide();
  }
  function maybeRemindBackup() {
    const meta = readBackupMeta();
    const decision = backupReminderDecision(meta.exportAt, Date.now(), backupProgressWorthSaving());
    if (decision.state !== 'never' && decision.state !== 'stale') return;
    if (Date.now() - meta.remindedAt < 7 * 86400000) return;
    meta.remindedAt = Date.now();
    writeBackupMeta(meta);
    showToast(decision.state === 'never'
      ? '아직 저장 백업이 없어요. 설정에서 파일이나 코드로 내보내 두세요.'
      : `마지막 저장 백업이 ${decision.days}일 전이에요. 설정에서 다시 내보내 두세요.`, 6000);
  }
  // Cycle 287: cached persistence state. Query on load without
  // requesting; request once on the first real gesture (Chrome's
  // engagement heuristic denies the load-time call), then
  // re-query and refresh the guide row if the state changed.
  let storagePersistence = storagePersistenceDecision(
    !!(navigator.storage && navigator.storage.persisted), null);
  let storagePersistenceBusy = false;
  function refreshStoragePersistence(request) {
    const st = navigator.storage;
    if (!st || !st.persisted || storagePersistenceBusy) return Promise.resolve(storagePersistence);
    storagePersistenceBusy = true;
    return st.persisted().then((persisted) => {
      if (!persisted && request && st.persist) {
        return st.persist().then(() => st.persisted()).catch(() => persisted);
      }
      return persisted;
    }).then((persisted) => {
      const next = storagePersistenceDecision(true, persisted === true);
      if (next.state !== storagePersistence.state) {
        storagePersistence = next;
        renderSaveGuide();
      }
      return storagePersistence;
    }).catch(() => storagePersistence).then((r) => {
      storagePersistenceBusy = false;
      return r;
    });
  }
  function renderSaveGuide() {
    const el = document.getElementById('save-guide');
    if (!el) return;
    // Read without collectSaveData's flush so opening the panel
    // never writes; the export buttons still flush for freshness.
    const data = {};
    for (const k of SAVE_EXPORT_KEYS) {
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    }
    const guide = buildSaveGuide({ data }, getPreImportSnapshot(), currentBackupDecision(), storagePersistence);
    el.innerHTML = `<div class="controls-hint save-guide-summary">${guide.summary}</div>`
      + guide.rows.map((r) => `<div class="controls-hint controls-guide-row save-guide-row"><strong>${r.label}</strong> ${r.note}</div>`).join('');
  }
  // Cycle 643: import outcome. A partial write (quota mid-apply)
  // used to reload into a mixed save -- some keys imported, some
  // original, some deleted -- leaving only the manual snapshot
  // restore. Now any failed/ unverified write rolls every key back
  // to its exact pre-import value; only if the rollback itself
  // fails does the caller reload into the mixed state.
  function saveImportOutcomeDecision(failed, rollbackFailed) {
    if (!failed) return 'applied';
    return rollbackFailed ? 'partial' : 'rolled-back';
  }
  function applySavePayload(payload) {
    // Snapshot current save first so a bad import is recoverable.
    // Cycle 37: if the snapshot cannot be written (quota), abort
    // instead of overwriting with no way back; report partial writes.
    // kotoba_pre_import_v1 is a single overwritten key, so only the
    // latest pre-import backup is ever kept. Restoring that snapshot
    // goes through this same path, so the pre-restore state becomes
    // the new snapshot and the restore itself can be undone.
    let snapshotText;
    try {
      snapshotText = JSON.stringify(collectSaveData());
      localStorage.setItem('kotoba_pre_import_v1', snapshotText);
      // Cycle 643: a snapshot that does not read back byte-exact
      // is no safety net; abort before touching any save key.
      if (localStorage.getItem('kotoba_pre_import_v1') !== snapshotText) {
        return { ok: false, failed: Object.keys(payload.data).length, reason: 'snapshot' };
      }
    } catch (e) {
      return { ok: false, failed: Object.keys(payload.data).length, reason: 'snapshot' };
    }
    // Cycle 643: exact pre-import values for every allowlisted key
    // (including _bak mirrors the export omits), captured after the
    // collect flush so rollback restores the flushed state.
    const before = {};
    for (const k of SAVE_KEYS) {
      try { before[k] = localStorage.getItem(k); } catch (e) { before[k] = null; }
    }
    let failed = 0;
    // Clean replace (cycle 52): drop allowlisted keys the payload does
    // not carry instead of mixing two saves together. Cycle 201:
    // community identity is replaced as one set only when the payload
    // carries a substantive part of it; a legacy export with no
    // identity keys preserves this device's nickname/blocked list/
    // delete tokens instead of wiping them on a rollback. Language
    // is a device preference: preserved when the payload has none.
    const hasIdentity = SAVE_IDENTITY_KEYS.some((k) =>
      k !== 'kotoba_mp_id' && k in payload.data);
    const removed = [];
    for (const k of SAVE_KEYS) {
      if (!(k in payload.data)) {
        if (k === 'kotoba-locale') continue;
        if (!hasIdentity && SAVE_IDENTITY_KEYS.indexOf(k) !== -1) continue;
        removed.push(k);
        try { localStorage.removeItem(k); } catch (e) { failed++; }
      }
    }
    Object.keys(payload.data).forEach((k) => {
      try { localStorage.setItem(k, payload.data[k]); } catch (e) { failed++; }
    });
    // Cycle 643: verify the landed state synchronously (no other
    // tab can interleave); a mismatch counts as a failed write.
    if (!failed) {
      for (const k of Object.keys(payload.data)) {
        try {
          if (localStorage.getItem(k) !== payload.data[k]) failed++;
        } catch (e) { failed++; }
      }
      for (const k of removed) {
        try {
          if (localStorage.getItem(k) !== null) failed++;
        } catch (e) { failed++; }
      }
    }
    if (failed) {
      // Roll back: drop keys that did not exist before first (frees
      // quota), then restore every original value byte-exact.
      let rollbackFailed = 0;
      for (const k of SAVE_KEYS) {
        if (before[k] !== null) continue;
        try { localStorage.removeItem(k); } catch (e) { rollbackFailed++; }
      }
      for (const k of SAVE_KEYS) {
        if (before[k] === null) continue;
        try { localStorage.setItem(k, before[k]); } catch (e) { rollbackFailed++; }
      }
      if (!rollbackFailed) {
        for (const k of SAVE_KEYS) {
          try {
            if (localStorage.getItem(k) !== before[k]) rollbackFailed++;
          } catch (e) { rollbackFailed++; }
        }
      }
      const outcome = saveImportOutcomeDecision(failed, rollbackFailed);
      if (outcome === 'rolled-back') {
        // In-memory state still matches storage, so pending
        // debounced writes stay valid and no reload is needed.
        return { ok: false, failed, reason: 'rolled-back' };
      }
      // Cycle 730: the mixed profile must not inherit the old
      // session's floor/shop/vitals after the reload either.
      invalidateSessionSnapshot();
      if (Study && Study.cancelPendingSave) Study.cancelPendingSave();
      if (window.KotobaRpg && window.KotobaRpg.cancelPendingSave) window.KotobaRpg.cancelPendingSave();
      return { ok: false, failed, rollbackFailed, reason: 'partial' };
    }
    // Cycle 730: drop the old profile's session snapshot and latch
    // its writer off before the reload (see invalidate above).
    // Rolled-back/snapshot-abort paths return earlier and keep the
    // still-valid current session untouched.
    invalidateSessionSnapshot();
    // Cycle 43: cancel any pending debounced write so neither the
    // timer nor the reload's beforeunload flush overwrites the
    // just-imported save with the old in-memory state.
    if (Study && Study.cancelPendingSave) Study.cancelPendingSave();
    if (window.KotobaRpg && window.KotobaRpg.cancelPendingSave) window.KotobaRpg.cancelPendingSave();
    return { ok: true, failed: 0 };
  }
  const saveStatus = document.getElementById('save-transfer-status');
  function setSaveStatus(msg) { if (saveStatus) saveStatus.textContent = msg; }
  let pendingImport = null;
  let pendingImportBtn = null;
  let pendingImportTimer = 0;
  let pendingImportArmedAt = 0; // cycle 686
  let importReadSeq = 0;
  const nextImportRead = () => ++importReadSeq;
  const importReadCurrent = (seq) =>
    importReadDecision(seq, importReadSeq) === 'apply';
  // Cycle 638: the armed confirm belongs to the button offerImport
  // relabeled. Both import buttons used to check only the global
  // pendingImport, so arming via paste and then tapping "파일
  // 가져오기" (label unchanged, intending the file picker) applied
  // the overwrite immediately -- the status line even promised
  // "같은 버튼을 한 번 더". Re-arming on the same button also
  // overwrote dataset.orig with '정말 덮어쓰기', leaving that label
  // stuck after the timeout. Track the armed button, restore any
  // previous button's label, and never recapture the armed label.
  function clearPendingImport() {
    pendingImport = null;
    clearTimeout(pendingImportTimer);
    if (pendingImportBtn && pendingImportBtn.dataset.orig != null) {
      pendingImportBtn.textContent = pendingImportBtn.dataset.orig;
      delete pendingImportBtn.dataset.orig;
    }
    pendingImportBtn = null;
  }
  function offerImport(payload, btn) {
    const valid = validateSavePayload(payload);
    if (!valid) {
      clearPendingImport();
      setSaveStatus('올바른 시부야 코토바 저장 파일이 아니에요.');
      return;
    }
    if (pendingImportBtn && pendingImportBtn !== btn) {
      const prev = pendingImportBtn;
      if (prev.dataset.orig != null) {
        prev.textContent = prev.dataset.orig;
        delete prev.dataset.orig;
      }
    }
    pendingImport = valid;
    pendingImportBtn = btn || null;
    pendingImportArmedAt = performance.now(); // cycle 686
    setSaveStatus(summarizeSavePayload(valid) + '을 찾았어요. 같은 버튼을 한 번 더 누르면 현재 기록을 덮어써요. 덮어쓰기 전 기록은 스냅샷으로 남아 복원할 수 있어요.');
    if (btn) {
      if (btn.dataset.orig == null) btn.dataset.orig = btn.textContent;
      btn.textContent = '정말 덮어쓰기';
    }
    clearTimeout(pendingImportTimer);
    pendingImportTimer = setTimeout(() => {
      clearPendingImport();
      setSaveStatus('');
    }, 8000);
  }
  function confirmImport(btn) {
    if (!pendingImport || btn !== pendingImportBtn) return false;
    // Cycle 686: swallow a too-fast second tap instead of falling
    // through to the picker/clipboard read (which would re-arm).
    if (!confirmTapAllowed(pendingImportArmedAt, performance.now())) return true;
    nextImportRead(); // a read still in flight must not re-arm mid-reload
    const payload = pendingImport;
    clearPendingImport();
    const applied = applySavePayload(payload);
    if (applied && !applied.ok && applied.reason === 'snapshot') {
      setSaveStatus('저장 공간이 부족해 가져오기를 중단했어요. 현재 기록은 그대로예요.');
      showToast('저장 공간 부족으로 가져오기를 중단했어요');
      return true;
    }
    if (applied && !applied.ok && applied.reason === 'rolled-back') {
      setSaveStatus('일부 항목을 저장하지 못해 원래 기록으로 되돌렸어요. 현재 기록은 그대로예요.');
      showToast('가져오기를 되돌렸어요. 현재 기록은 그대로예요');
      return true;
    }
    if (applied && !applied.ok) {
      setSaveStatus(`일부 항목(${applied.failed}개)을 저장하지 못했어요. 새로고침해요…`);
      showToast('일부 저장 항목을 가져오지 못했어요');
      setTimeout(() => location.reload(), 900);
      return true;
    }
    setSaveStatus('가져오기 완료! 새로고침해요…');
    showToast('저장 데이터를 가져왔어요');
    setTimeout(() => location.reload(), 600);
    return true;
  }
  const btnSaveExport = document.getElementById('btn-save-export');
  if (btnSaveExport) btnSaveExport.addEventListener('click', () => {
    const payload = collectSaveData();
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'shibuya-kotoba-save-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    recordSaveExport();
    setSaveStatus('저장 파일을 내보냈어요 (' + Object.keys(payload.data).length + '개 항목).');
    Sound.ui();
  });
  const btnSaveCopy = document.getElementById('btn-save-copy');
  if (btnSaveCopy) btnSaveCopy.addEventListener('click', async () => {
    const text = JSON.stringify(collectSaveData());
    try { await navigator.clipboard.writeText(text); recordSaveExport(); setSaveStatus('저장 코드를 복사했어요. 메모 앱 등에 붙여넣어 보관하세요.'); }
    catch (e) { setSaveStatus('복사에 실패했어요. 파일 내보내기를 이용해 주세요.'); }
    Sound.ui();
  });
  const saveFileInput = document.getElementById('save-import-file');
  const btnSaveImport = document.getElementById('btn-save-import');
  if (btnSaveImport && saveFileInput) {
    btnSaveImport.addEventListener('click', () => {
      if (pendingImport && confirmImport(btnSaveImport)) return;
      saveFileInput.click();
    });
    saveFileInput.addEventListener('change', () => {
      const f = saveFileInput.files && saveFileInput.files[0];
      saveFileInput.value = '';
      if (!f) return;
      if (f.size > SAVE_MAX_BYTES) { nextImportRead(); setSaveStatus('파일이 너무 커요.'); return; }
      const seq = nextImportRead();
      f.text().then((t) => {
        if (!importReadCurrent(seq)) return;
        try { offerImport(JSON.parse(t), btnSaveImport); } catch (e) { setSaveStatus('파일을 읽을 수 없어요.'); }
      }).catch(() => { if (importReadCurrent(seq)) setSaveStatus('파일을 읽을 수 없어요.'); });
    });
  }
  const btnSavePaste = document.getElementById('btn-save-paste');
  if (btnSavePaste) btnSavePaste.addEventListener('click', async () => {
    if (pendingImport && confirmImport(btnSavePaste)) return;
    const seq = nextImportRead();
    try {
      const t = await navigator.clipboard.readText();
      if (!importReadCurrent(seq)) return;
      offerImport(JSON.parse(t), btnSavePaste);
    } catch (e) {
      if (importReadCurrent(seq)) setSaveStatus('클립보드에서 저장 코드를 읽을 수 없어요. 파일 가져오기를 이용해 주세요.');
    }
  });
  // Cycle 268: a save file dropped anywhere on the window
  // (boot-loader guard) enters the same import flow as the
  // picker. Open the controls panel so the confirm button and
  // status line are visible; nothing is overwritten until the
  // player presses it, exactly like the picker path.
  // The panel lives inside the HUD layer, which is hidden on the
  // title screen -- exactly where a player transferring devices
  // pastes/drops a save. Float it on <body> while the HUD is
  // hidden and put it back when it closes.
  let savePanelHome = null;
  function openSaveImportPanel() {
    const panel = document.getElementById('controls-panel');
    if (!panel) return;
    if (hudLayer && hudLayer.classList.contains('hidden')
      && panel.parentNode !== document.body) {
      savePanelHome = { parent: panel.parentNode, next: panel.nextSibling };
      document.body.appendChild(panel);
      panel.classList.add('save-import-floating');
      new MutationObserver(() => {
        if (!panel.classList.contains('hidden') || !savePanelHome) return;
        panel.classList.remove('save-import-floating');
        savePanelHome.parent.insertBefore(panel, savePanelHome.next);
        savePanelHome = null;
      }).observe(panel, { attributes: true, attributeFilter: ['class'] });
    }
    // Cycle 516: save section is a fold now; import flows open it
    // so the confirm button and status line are visible.
    const saveSection = document.getElementById('controls-save-section');
    if (saveSection) saveSection.open = true;
    if (panel.classList.contains('hidden')) {
      panel.classList.remove('hidden');
      if (typeof renderSaveGuide === 'function') renderSaveGuide();
    }
  }
  function revealSaveImportStatus(btn) {
    const saveSection = document.getElementById('controls-save-section');
    if (saveSection) saveSection.open = true;
    const statusEl = document.getElementById('save-transfer-status');
    if (btn) btn.focus({ preventScroll: true });
    const panel = document.getElementById('controls-panel');
    if (panel) panel.scrollTop = panel.scrollHeight;
    else if (statusEl) statusEl.scrollIntoView({ block: 'end' });
  }
  function handleSaveDrop(detail) {
    window.KotobaPendingSaveDrop = null;
    if (!detail) return;
    openSaveImportPanel();
    if (detail.rejected || !detail.file) {
      nextImportRead();
      setSaveStatus('저장 파일(.json)만 가져올 수 있어요.');
      showToast('저장 파일(.json)만 가져올 수 있어요');
      return;
    }
    const f = detail.file;
    if (f.size > SAVE_MAX_BYTES) {
      nextImportRead();
      setSaveStatus('파일이 너무 커요.');
      showToast('파일이 너무 커요.');
      return;
    }
    const seq = nextImportRead();
    f.text().then((t) => {
      if (!importReadCurrent(seq)) return;
      try {
        offerImport(JSON.parse(t), btnSaveImport);
        revealSaveImportStatus(btnSaveImport);
        showToast('저장 파일을 찾았어요. 설정에서 확인해 주세요.');
      }
      catch (e) {
        setSaveStatus('파일을 읽을 수 없어요.');
        showToast('파일을 읽을 수 없어요.');
      }
    }).catch(() => {
      if (!importReadCurrent(seq)) return;
      setSaveStatus('파일을 읽을 수 없어요.');
      showToast('파일을 읽을 수 없어요.');
    });
  }
  window.addEventListener('kotoba:save-file-drop',
    (e) => handleSaveDrop(e.detail));
  if (window.KotobaPendingSaveDrop) {
    handleSaveDrop(window.KotobaPendingSaveDrop);
  }
  // Cycle 269: Ctrl/⌘+V paste import (see pasteImportDecision).
  // Only a payload that fully validates opens the panel and arms
  // the overwrite button; every other paste is left alone.
  document.addEventListener('paste', (e) => {
    const el = e.target;
    const editable = !!(el && (isTextEntryTarget(
      el.tagName, el.type, el.isContentEditable)
      || String(el.tagName || '').toUpperCase() === 'SELECT'));
    const cd = e.clipboardData;
    const files = cd && cd.files;
    const decision = pasteImportDecision({
      editable,
      hasFiles: !!(files && files.length),
      text: cd && typeof cd.getData === 'function'
        ? cd.getData('text') : '',
      maxBytes: SAVE_MAX_BYTES
    });
    if (decision === 'file') {
      const pick = window.KotobaDropGuard
        && window.KotobaDropGuard._pickSaveDropFile;
      const file = pick ? pick(files) : null;
      if (!file) return;
      e.preventDefault();
      handleSaveDrop({ file });
      return;
    }
    if (decision !== 'text') return;
    let parsed = null;
    try { parsed = JSON.parse(cd.getData('text').trim()); }
    catch (err) { return; }
    if (!validateSavePayload(parsed)) return;
    e.preventDefault();
    nextImportRead(); // synchronous paste supersedes any in-flight read
    openSaveImportPanel();
    offerImport(parsed, btnSavePaste || btnSaveImport);
    revealSaveImportStatus(btnSavePaste || btnSaveImport);
    showToast('저장 코드를 찾았어요. 설정에서 확인해 주세요.');
  });
  // Cycle 52: pre-import snapshot restore UI. The snapshot existed
  // since cycle 22 but had no way back short of the dev console.
  const btnSaveRestore = document.getElementById('btn-save-restore');
  const saveRestoreInfo = document.getElementById('save-restore-info');
  let pendingRestore = false;
  let pendingRestoreArmedAt = 0; // cycle 686
  let pendingRestoreTimer = 0;
  function renderSaveRestore() {
    if (!btnSaveRestore) return;
    const snap = getPreImportSnapshot();
    if (!snap) {
      btnSaveRestore.classList.add('hidden');
      if (saveRestoreInfo) saveRestoreInfo.textContent = '';
      return;
    }
    btnSaveRestore.classList.remove('hidden');
    if (!pendingRestore) btnSaveRestore.textContent = '가져오기 전 기록으로 복원';
    if (saveRestoreInfo) {
      saveRestoreInfo.textContent = '복원 지점: ' + summarizeSavePayload(snap);
    }
  }
  if (btnSaveRestore) btnSaveRestore.addEventListener('click', () => {
    const snap = getPreImportSnapshot();
    if (!snap) { renderSaveRestore(); return; }
    if (!pendingRestore) {
      pendingRestore = true;
      pendingRestoreArmedAt = performance.now(); // cycle 686
      btnSaveRestore.textContent = '정말 복원하기';
      setSaveStatus(summarizeSavePayload(snap) + '으로 되돌려요. 한 번 더 누르면 현재 기록을 덮어써요. 지금 기록도 스냅샷으로 남아 다시 되돌릴 수 있어요.');
      clearTimeout(pendingRestoreTimer);
      pendingRestoreTimer = setTimeout(() => {
        pendingRestore = false;
        renderSaveRestore();
        setSaveStatus('');
      }, 8000);
      return;
    }
    // Cycle 686: a double-tap must not confirm the restore.
    if (!confirmTapAllowed(pendingRestoreArmedAt, performance.now())) return;
    clearTimeout(pendingRestoreTimer);
    pendingRestore = false;
    const applied = applySavePayload(snap);
    if (applied && !applied.ok && applied.reason === 'snapshot') {
      setSaveStatus('저장 공간이 부족해 복원을 중단했어요. 현재 기록은 그대로예요.');
      showToast('저장 공간 부족으로 복원을 중단했어요');
      renderSaveRestore();
      return;
    }
    if (applied && !applied.ok && applied.reason === 'rolled-back') {
      setSaveStatus('일부 항목을 저장하지 못해 원래 기록으로 되돌렸어요. 현재 기록은 그대로예요.');
      showToast('복원을 되돌렸어요. 현재 기록은 그대로예요');
      renderSaveRestore();
      return;
    }
    if (applied && !applied.ok) {
      setSaveStatus(`일부 항목(${applied.failed}개)을 저장하지 못했어요. 새로고침해요…`);
      showToast('일부 저장 항목을 복원하지 못했어요');
      setTimeout(() => location.reload(), 900);
      return;
    }
    setSaveStatus('복원 완료! 새로고침해요…');
    showToast('가져오기 전 기록으로 복원했어요');
    setTimeout(() => location.reload(), 600);
  });
  renderSaveRestore();
  renderSaveGuide();
  setTimeout(maybeRemindBackup, 4000);
  refreshStoragePersistence(false);
  window.addEventListener('pointerdown', () => refreshStoragePersistence(true), { once: true });
  window.addEventListener('keydown', () => refreshStoragePersistence(true), { once: true });
  // Exposed for stub tests.
  window.KotobaSaveTransfer = {
    collectSaveData, validateSavePayload, applySavePayload,
    saveImportOutcomeDecision, importReadDecision,
    summarizeSavePayload, getPreImportSnapshot, buildSaveGuide, SAVE_KEYS,
    SAVE_EXPORT_KEYS, SAVE_IDENTITY_KEYS, validateSaveIdentityShapes,
    backupReminderDecision, readBackupMeta, recordSaveExport, maybeRemindBackup,
    storagePersistenceDecision, refreshStoragePersistence,
    getStoragePersistence: () => storagePersistence
  };

  document.getElementById('btn-phone').addEventListener('click', () => openPhone('home'));
  // Cycle 573 (user feedback): the outfit menu was only reachable via
  // the dog avatar / note tab, so the player could not find it. The
  // HUD now carries a labelled 착장 button straight to the wardrobe.
  document.getElementById('btn-wardrobe').addEventListener('click', () => openPhone('shiba'));
  document.getElementById('btn-phone-close').addEventListener('click', closePhone);
  document.querySelectorAll('.p-tab').forEach((t) => t.addEventListener('click', () => {
    if (window.KotobaUI && window.KotobaUI.renderPhoneTab) window.KotobaUI.renderPhoneTab(t.dataset.tab);
    else { renderPhoneTab(t.dataset.tab); withUI((ui) => { if (state.mode === 'phone') ui.renderPhoneTab(t.dataset.tab); }); }
  }));
  window.addEventListener('kotoba:profile-updated', () => {
    updateHudBars();
    updateNpcProgressHud();
  });
  window.addEventListener('kotoba:study-ready', () => {
    initOsmShibuyaWorld();
    updateHudBars();
    // Cycle 34: clear the title loading line once core data is in
    // (a degraded-failure notice, if any, is re-shown right after
    // by the study-load-failed event / boot-loader handler).
    if (!(Study && Study.getFailedData && Study.getFailedData().length)) hideBootStatus();
  });
  if (Study && Study.db && Study.db.loaded) {
    initOsmShibuyaWorld();
  }
  // Cycle 320: Large Zone Map Overlay on minimap tap across all outdoor/road zones.
  const zoneMapDialog = document.getElementById('zone-map-dialog');
  const zoneMapTitle = document.getElementById('zone-map-title');
  const zoneMapSubtitle = document.getElementById('zone-map-subtitle');
  const zoneMapCanvas = document.getElementById('zone-map-canvas');
  const zoneMapLegend = document.getElementById('zone-map-legend');
  const zoneMapPlaces = document.getElementById('zone-map-places');

  // Safari fallback for <dialog closedby="any"> even before study-ui lazy-loads.
  if (zoneMapDialog && !('closedBy' in HTMLDialogElement.prototype) && !zoneMapDialog.dataset.zmapOutsideBound) {
    zoneMapDialog.dataset.zmapOutsideBound = '1';
    let zmapPressedOut = false;
    let zmapOpenedAt = 0;
    const isOutsideDialog = (e) => {
      const r = zoneMapDialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    new MutationObserver(() => {
      if (zoneMapDialog.open) { zmapOpenedAt = performance.now(); zmapPressedOut = false; }
    }).observe(zoneMapDialog, { attributes: true, attributeFilter: ['open'] });
    zoneMapDialog.addEventListener('pointerdown', (e) => {
      zmapPressedOut = isOutsideDialog(e) && performance.now() > zmapOpenedAt;
    });
    zoneMapDialog.addEventListener('pointerup', (e) => {
      if (zmapPressedOut && isOutsideDialog(e)) zoneMapDialog.close();
    });
  }

  function getActiveZoneMapOverview() {
    if (state.mode === 'dungeon' && window.ShibuyaDungeon && window.ShibuyaDungeon.getMapOverview) {
      return window.ShibuyaDungeon.getMapOverview();
    }
    if (state.mode === 'outskirts' && window.ShibuyaOutskirts && window.ShibuyaOutskirts.getMapOverview) {
      return window.ShibuyaOutskirts.getMapOverview();
    }
    const zSys = getCustomZoneSystem(state.mode);
    if (zSys && typeof zSys.getMapOverview === 'function') {
      return zSys.getMapOverview();
    }
    return null;
  }

  function renderZoneMapCanvas(canvas, info, player, camYaw) {
    if (!canvas || !info) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const pad = 22;
    const drawW = w - pad * 2;
    const drawH = h - pad * 2;
    const halfX = (info.bounds && info.bounds.halfX) || 50;
    const halfZ = (info.bounds && info.bounds.halfZ) || 70;
    const toX = (x) => pad + ((x + halfX) / (halfX * 2)) * drawW;
    const toY = (z) => pad + ((z + halfZ) / (halfZ * 2)) * drawH;

    // 1. Background & Full Zone Base Map (unclipped square framing)
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = info.bgColor || '#1e293b';
    ctx.fillRect(0, 0, w, h);
    if (info.baseCanvas) {
      ctx.drawImage(info.baseCanvas, pad, pad, drawW, drawH);
    }

    // Subtle frame border around playable zone canvas
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(pad, pad, drawW, drawH);

    // 2. Shop / building footprints
    for (const r of info.rects || []) {
      const rx = toX(r.x - r.w / 2);
      const ry = toY(r.z - r.d / 2);
      const rw = (r.w / (halfX * 2)) * drawW;
      const rd = (r.d / (halfZ * 2)) * drawH;
      ctx.fillStyle = r.color || 'rgba(100, 116, 139, 0.7)';
      ctx.fillRect(rx, ry, rw, rd);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(rx, ry, rw, rd);
    }

    // 3. Optional extra dots (Yoyogi gather nodes / mobs)
    for (const d of info.dots || []) {
      ctx.fillStyle = d.color || '#fde047';
      ctx.beginPath();
      ctx.arc(toX(d.x), toY(d.z), d.r || 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. NPC dots
    for (const n of info.npcs || []) {
      const nx = toX(n.x), ny = toY(n.z);
      ctx.fillStyle = n.color || (n.done ? '#22c55e' : '#f59e0b');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(nx, ny, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      if (n.done) {
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(nx - 2.6, ny + 0.2);
        ctx.lineTo(nx - 0.6, ny + 2.4);
        ctx.lineTo(nx + 3.0, ny - 2.2);
        ctx.stroke();
      }
    }

    // 5. Landmark & portal markers + collision-free pill labels
    const T = (s) => (window.KotobaI18n && window.KotobaI18n.t) ? window.KotobaI18n.t(s) : s;
    const placedBoxes = [];
    const drawPillLabel = (cx, cy, text, bg, fg, priority) => {
      ctx.save();
      ctx.font = priority ? '800 17px system-ui, -apple-system, sans-serif' : '700 15px system-ui, -apple-system, sans-serif';
      const tw = ctx.measureText(text).width;
      const bw = tw + 16;
      const bh = priority ? 26 : 23;
      const candidates = [
        [cx - bw / 2, cy - bh - 12],
        [cx - bw / 2, cy + 12],
        [cx + 12, cy - bh / 2],
        [cx - bw - 12, cy - bh / 2],
        [cx - bw / 2, cy - bh - 34],
        [cx - bw / 2, cy + 34]
      ];
      let bx = candidates[0][0], by = candidates[0][1];
      for (const [tx, ty] of candidates) {
        const clampedX = Math.max(8, Math.min(w - bw - 8, tx));
        const clampedY = Math.max(8, Math.min(h - bh - 8, ty));
        const overlaps = placedBoxes.some((b) =>
          clampedX < b.x + b.w + 4 && clampedX + bw + 4 > b.x &&
          clampedY < b.y + b.h + 3 && clampedY + bh + 3 > b.y
        );
        if (!overlaps) { bx = clampedX; by = clampedY; break; }
      }
      bx = Math.max(8, Math.min(w - bw - 8, bx));
      by = Math.max(8, Math.min(h - bh - 8, by));
      placedBoxes.push({ x: bx, y: by, w: bw, h: bh });

      ctx.fillStyle = bg;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.6;
      const rad = bh / 2;
      ctx.beginPath();
      ctx.moveTo(bx + rad, by);
      ctx.lineTo(bx + bw - rad, by);
      ctx.quadraticCurveTo(bx + bw, by, bx + bw, by + rad);
      ctx.lineTo(bx + bw, by + bh - rad);
      ctx.quadraticCurveTo(bx + bw, by + bh, bx + bw - rad, by + bh);
      ctx.lineTo(bx + rad, by + bh);
      ctx.quadraticCurveTo(bx, by + bh, bx, by + bh - rad);
      ctx.lineTo(bx, by + rad);
      ctx.quadraticCurveTo(bx, by, bx + rad, by);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = fg;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + bw / 2, by + bh / 2 + 0.5);
      ctx.restore();
    };

    // Reserve compass box in top-right so labels never collide with it
    placedBoxes.push({ x: w - 58, y: 8, w: 50, h: 50 });

    for (const lm of info.landmarks || []) {
      const lx = toX(lm.x), ly = toY(lm.z);
      ctx.save();
      ctx.fillStyle = lm.color || '#f59e0b';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.4;
      if (lm.kind === 'dungeon') {
        // Diamond for dungeon entrance
        ctx.beginPath();
        ctx.moveTo(lx, ly - 10);
        ctx.lineTo(lx + 10, ly);
        ctx.lineTo(lx, ly + 10);
        ctx.lineTo(lx - 10, ly);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (lm.kind === 'portal') {
        // Rounded ring circle for portal
        ctx.beginPath();
        ctx.arc(lx, ly, 8.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.arc(lx, ly, 7.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    // 6. Player position (halo ring + directional chevron + "나" badge)
    const px = toX(player.x), py = toY(player.z);
    ctx.save();
    ctx.fillStyle = 'rgba(14, 165, 233, 0.28)';
    ctx.beginPath();
    ctx.arc(px, py, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0ea5e9';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.translate(px, py);
    ctx.rotate(-(camYaw || 0));
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    ctx.moveTo(0, -13);
    ctx.lineTo(9.5, 10);
    ctx.lineTo(0, 5);
    ctx.lineTo(-9.5, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    drawPillLabel(px, py, T('나'), '#0284c7', '#ffffff', true);

    // Draw landmark labels after player label so player always claims prime spot
    for (const lm of info.landmarks || []) {
      const lx = toX(lm.x), ly = toY(lm.z);
      const label = T(lm.label || '');
      if (!label) continue;
      const bg = lm.kind === 'dungeon' ? 'rgba(153, 27, 27, 0.92)'
        : lm.kind === 'portal' ? 'rgba(15, 23, 42, 0.90)'
        : 'rgba(30, 41, 59, 0.86)';
      drawPillLabel(lx, ly, lm.locked ? `🔒 ${label}` : label, bg, '#ffffff', false);
    }

    // 7. Compass N badge (top-right)
    ctx.save();
    const cx = w - 34, cy = 34;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f87171';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + 4.5, cy - 2);
    ctx.lineTo(cx - 4.5, cy - 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 12px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', cx, cy + 7);
    ctx.restore();
  }

  function openZoneMapModal() {
    if (!zoneMapDialog) return false;
    const info = getActiveZoneMapOverview();
    if (!info) return false;
    const T = (s) => (window.KotobaI18n && window.KotobaI18n.t) ? window.KotobaI18n.t(s) : s;
    const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    if (zoneMapTitle) {
      zoneMapTitle.innerHTML = `<svg class="ui-ico" aria-hidden="true"><use href="#k-ico-map"></use></svg> ${esc(T(info.titleKo || '구역 전체 지도'))}`;
    }
    if (zoneMapSubtitle) {
      const npcList = info.npcs || [];
      const doneNpc = npcList.filter((n) => n.done).length;
      const npcSummary = npcList.length ? ` · NPC ${doneNpc}/${npcList.length}` : '';
      zoneMapSubtitle.textContent = `${T(info.subtitleKo || '')}${npcSummary}`;
    }
    renderZoneMapCanvas(zoneMapCanvas, info, state.player, state.cam.yaw);

    if (zoneMapLegend) {
      const items = [
        { label: '내 위치', color: '#0ea5e9' },
        ...(info.legend || [])
      ];
      zoneMapLegend.innerHTML = items.map((it) =>
        `<span><i class="legend-swatch" style="background:${esc(it.color)}"></i> ${esc(T(it.label))}</span>`
      ).join('');
    }
    if (zoneMapPlaces) {
      const sorted = (info.landmarks || []).slice().map((lm) => ({
        ...lm,
        dist: Math.round(Math.hypot(lm.x - state.player.x, lm.z - state.player.z))
      })).sort((a, b) => a.dist - b.dist);
      zoneMapPlaces.innerHTML = sorted.map((lm) => {
        const cls = `zone-map-chip${lm.done ? ' is-done' : ''}${lm.locked ? ' is-locked' : ''}`;
        const labelTxt = `${lm.locked ? '🔒 ' : ''}${T(lm.label)}${lm.done ? ' ✓' : ''}`;
        return `<span class="${cls}"><i class="zone-map-chip-dot" style="background:${esc(lm.color || '#f59e0b')}"></i><span>${esc(labelTxt)}</span><span class="zone-map-chip-dist">${lm.dist}m</span></span>`;
      }).join('');
    }
    if (!zoneMapDialog.open) zoneMapDialog.showModal();
    const zoneMapBody = document.getElementById('zone-map-body');
    if (zoneMapBody) zoneMapBody.scrollTop = 0; // cycle 719: new surface, top
    return true;
  }

  if (minimapWrap) {
    minimapWrap.addEventListener('click', (e) => {
      e.stopPropagation();
      if (state.mode === 'world') {
        Sound.ui();
        withUI(lazyRetryStillHere((ui) => ui.openFullMapModal()));
        return;
      }
      if (getActiveZoneMapOverview()) {
        Sound.ui();
        openZoneMapModal();
      }
    });
  }
  if (btnGpsClear) {
    btnGpsClear.addEventListener('click', (e) => {
      e.stopPropagation();
      questWpSuppressedKey = questWpKey;
      onboarding.gpsMuted = true;
      if (window.ShibuyaNpcs) window.ShibuyaNpcs.setWaypoint(null);
      if (gpsBanner) gpsBanner.classList.add('hidden');
      Sound.ui();
    });
  }

  // Cycle 43: minimap full redraw (144x144 canvas, radar pins,
  // base-image blit) ran every frame. 120ms (~8fps) is visually
  // identical for a radar and cuts the cost ~7x at 60fps.
  let minimapLastAt = 0;
  function minimapDue() {
    const nowMs = performance.now();
    if (nowMs - minimapLastAt < 120) return false;
    minimapLastAt = nowMs;
    return true;
  }
  function drawMinimap() {
    if (state.mode !== 'world') return;
    if (useOsmWorld && window.ShibuyaNpcs) {
      window.ShibuyaNpcs.drawRadar(minimapCtx, minimapCanvas.width, minimapCanvas.height, state.player, state.cam.yaw, specialWorldSpots);
      return;
    }
    const w = minimapCanvas.width, h = minimapCanvas.height, c = minimapCtx;
    c.fillStyle = '#090e20';
    c.fillRect(0, 0, w, h);
    const scale = w / 92, cx = w / 2, cy = h / 2;
    c.fillStyle = '#1f2a4a';
    c.fillRect(cx - 12, 0, 24, h);
    c.fillRect(0, cy - 12, w, 24);
    c.fillStyle = '#334475';
    Data.buildings.forEach((b) => {
      if (b.type === 'cylinder') {
        c.beginPath(); c.arc(cx + b.x * scale, cy + b.z * scale, b.r * scale, 0, Math.PI * 2); c.fill();
      } else {
        c.fillRect(cx + (b.x - b.w / 2) * scale, cy + (b.z - b.d / 2) * scale, b.w * scale, b.d * scale);
      }
    });
    Data.interactables.forEach((it) => {
      c.fillStyle = it.kind === 'seal' || it.kind === 'boss_gate' ? '#d96c75' : '#e0aa3e';
      c.beginPath(); c.arc(cx + it.x * scale, cy + it.z * scale, 3.2, 0, Math.PI * 2); c.fill();
    });
    c.fillStyle = '#d95d4e';
    state.enemies.forEach((e) => { c.beginPath(); c.arc(cx + e.x * scale, cy + e.z * scale, 2.8, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = '#5b9db8';
    c.beginPath(); c.arc(cx + state.player.x * scale, cy + state.player.z * scale, 4, 0, Math.PI * 2); c.fill();
  }

  let dungeonObjectiveShown = '';
  let lastTime = performance.now();
  let fpsAccum = 0, fpsFrames = 0;

  // Cycle 49: reading/selection UI pauses the game. Native dialogs
  // (RPG hub, map, encounter, level test), the controls panel, and
  // the phone used to leave enemy AI, projectiles, parry/chant
  // timers, combo/SP, time, and weather running behind the menu.
  const pauseDialogEls = Array.from(document.querySelectorAll('dialog'));
  const controlsPanelEl = document.getElementById('controls-panel');
  let uiPauseActive = false;
  let uiPauseStartedAt = 0;
  let uiPausePlanterHealAt = 0;
  // Cycle 236: pause has two reasons -- a reading/selection UI
  // (cycle 49) and the page being hidden. Hiding stops rAF, so the
  // world freezes, but the wall-clock buff (90-300s) and planter
  // cooldown kept expiring: a phone call or app switch ate the
  // whole buff while nothing moved. Both reasons share the same
  // start/end transition; the buff clock only resumes when the
  // last reason clears (UI open + hide + show stays paused).
  /*PAUSE-CORE-START*/
  function pauseReasonStep(reasons, reason, on) {
    const cur = (Array.isArray(reasons) ? reasons : [])
      .filter((r) => r === 'ui' || r === 'hidden');
    const valid = reason === 'ui' || reason === 'hidden';
    let next = cur;
    if (valid && on && !cur.includes(reason)) next = [...cur, reason];
    if (valid && !on && cur.includes(reason)) {
      next = cur.filter((r) => r !== reason);
    }
    return {
      reasons: next,
      paused: next.length > 0,
      transition: !cur.length && next.length ? 'start'
        : cur.length && !next.length ? 'end' : null,
    };
  }
  // Cycle 240: every reading/typing layer pauses the world. The
  // back/Esc/Tab layer stack (204/216/217) knew dialogue, chat and
  // the pet menu, but this pause set did not -- so enemies, timers
  // and the clock kept running while the player read an NPC
  // conversation or typed a chat message (cycle 67 fixed the same
  // omission for the ougi modal only).
  function uiPauseDecision(flags) {
    const f = flags || {};
    return !!(f.dialog || f.controls || f.phone || f.ougi
      || f.dialogue || f.chat || f.petMenu);
  }
  // Cycle 241: a paused world behind a fully-covering opaque sheet
  // (portrait phone note: 100vw x 100dvh) was still rendered at
  // 60fps -- identical frames nobody can see, heating the phone and
  // competing with sheet scrolling while studying. Skip the render
  // when the cover ratio is effectively total, but keep a 1s
  // heartbeat render (resize / context-restore / peer positions
  // refresh) and never starve a pending scene capture.
  function coveredRenderDecision(opts) {
    const o = opts || {};
    if (!o.uiPaused || o.pendingCaptures) return false;
    const ratio = Number(o.coverRatio);
    if (!(ratio >= 0.98)) return false;
    const since = Number(o.sinceLastRenderMs);
    return !(since >= 1000);
  }
  // Cycle 242: the covered branch measured the sheet with
  // querySelector + getBoundingClientRect on every rAF tick --
  // a forced-layout read 60x/sec while the player scrolls the
  // sheet, undermining cycle 241's savings. The cover ratio only
  // changes on open/resize/rotation, so re-measure at most twice
  // a second (the sheet-in scale animation still crosses 0.98
  // within one interval) or immediately after an invalidation.
  function coverMeasureDecision(opts) {
    const o = opts || {};
    if (!o.phoneOpen) return false;
    if (o.invalidated) return true;
    const age = Number(o.nowMs) - Number(o.lastMeasuredAtMs);
    return !(age >= 0 && age < 500);
  }
  // Cycle 242: covered frames are nearly free (no render), so
  // feeding them to adaptive quality (cycle 43) read as a fast
  // GPU: a weak phone that had stepped pixelRatio down stepped
  // back up every ~14s of studying, resizing the drawing buffer
  // behind the sheet and returning to the world at a resolution
  // it had already proven it cannot hold. Only frames that
  // actually rendered the visible world may vote on quality.
  function frameQualitySampleDecision(opts) {
    const o = opts || {};
    if (o.covered || o.ambient) return false;
    const ms = Number(o.frameMs);
    return ms > 0 && ms <= 250;
  }
  // Cycle 243: ambient scenes rendered at full refresh forever.
  // The title camera orbits at 0.16 rad/s behind the title card
  // and the death modal freezes the world, yet both rendered
  // 60-120fps indefinitely -- pure battery/heat while the player
  // reads, decides, or left the tab open on the title. Cap the
  // title orbit at ~30fps (indistinguishable at that orbit speed)
  // and the frozen death scene at the same 1s heartbeat as the
  // covered sheet. Pending captures always force a render, and
  // ambient frames do not vote on adaptive quality either (the
  // title scene is lighter than gameplay, so its frames read as
  // a faster GPU than the world will).
  function ambientRenderDecision(opts) {
    const o = opts || {};
    if (o.pendingCaptures) return false;
    const since = Number(o.sinceLastRenderMs);
    if (!Number.isFinite(since)) return false;
    if (o.dead) return !(since >= 1000);
    if (o.title) return !(since >= 1000 / 30);
    return false;
  }
  // Cycle 244: dialogue camera easing was a fixed lerp factor per
  // frame (0.18/0.20/0.14), so the same conversation framed itself
  // twice as fast on a 120Hz phone as on a 60Hz one and crawled on
  // a 30fps device -- the cinematic close-up arrived before the
  // first line on high-refresh screens. Convert a per-frame factor
  // tuned at 60fps into the equivalent factor for the actual frame
  // time: remaining distance multiplies by (1-a) each 1/60s, so
  // after dt it multiplies by (1-a)^(dt*60). At exactly 60fps the
  // factor is unchanged; splitting one frame into two half frames
  // lands in the same place. Garbage inputs do not move the camera.
  function dampFactor(perFrameAt60, dtSec) {
    const a = Number(perFrameAt60);
    const dt = Number(dtSec);
    if (!Number.isFinite(a) || !Number.isFinite(dt) || dt <= 0) return 0;
    if (a <= 0) return 0;
    if (a >= 1) return 1;
    return 1 - Math.pow(1 - a, dt * 60);
  }
  // Cycle 245: same conversion for keep-factors (pet trot settle
  // 0.85, weapon return 0.82): keep^(dt*60), identity at 60fps,
  // garbage inputs decay nothing. Shared copy lives in toon.js
  // (KotobaToon.decayFactor) for props/dungeon/outskirts.
  function decayFactor(keepPerFrameAt60, dtSec) {
    const keep = Number(keepPerFrameAt60);
    const dt = Number(dtSec);
    if (!Number.isFinite(keep) || !Number.isFinite(dt) || dt <= 0) return 1;
    if (keep <= 0) return 0;
    if (keep >= 1) return 1;
    return Math.pow(keep, dt * 60);
  }
  // Cycle 246: camera follow/FOV, pet follow, player yaw/anim and
  // sprint blend smoothed with Math.min(1, dt*k), a first-order
  // approximation whose convergence after 0.5s differed ~70% between
  // 30fps and 120Hz at k=8 -- the main camera literally trailed
  // further behind on high-refresh phones. Exact rate conversion
  // preserving the 60fps factor k/60 (see toon.js rateDampFactor).
  function rateDampFactor(ratePerSec, dtSec) {
    const rate = Number(ratePerSec);
    if (!Number.isFinite(rate) || rate <= 0) return 0;
    if (rate >= 60) return Number(dtSec) > 0 ? 1 : 0;
    return dampFactor(rate / 60, dtSec);
  }
  /*PAUSE-CORE-END*/
  let pauseReasons = [];
  let chatPanelEl = null;
  // Cycle 242: cached sheet cover ratio (see coverMeasureDecision).
  let coverRatioCache = 0;
  let coverMeasuredAt = -Infinity;
  let coverMeasureCount = 0;
  let coverMeasureInvalidated = true;
  function isUiPauseOpen() {
    if (!chatPanelEl) chatPanelEl = document.getElementById('mp-chat-panel');
    const shown = (el) => !!(el && !el.classList.contains('hidden'));
    return uiPauseDecision({
      dialog: pauseDialogEls.some((d) => d.open),
      controls: shown(controlsPanelEl),
      phone: shown(phoneModal),
      ougi: shown(ougiModal),
      dialogue: shown(dlgModal),
      chat: shown(chatPanelEl),
      petMenu: shown(petQuickMenu),
    });
  }
  function syncPauseReason(reason, on) {
    const step = pauseReasonStep(pauseReasons, reason, on);
    pauseReasons = step.reasons;
    if (!step.transition) return;
    uiPauseActive = step.paused;
    const nowMs = Date.now();
    if (step.transition === 'start') {
      uiPauseStartedAt = nowMs;
      uiPausePlanterHealAt = planterHealAt > nowMs ? planterHealAt : 0;
      clearHeldInputs(); // keys/buffer/drag/pinch/ougi timer/joystick
      if (window.KotobaRpg && window.KotobaRpg.setBuffClockPaused) {
        window.KotobaRpg.setBuffClockPaused(true, nowMs);
      }
    } else {
      const durationMs = Math.max(0, nowMs - uiPauseStartedAt);
      if (uiPausePlanterHealAt && planterHealAt === uiPausePlanterHealAt) {
        planterHealAt += durationMs;
      }
      uiPauseStartedAt = 0;
      uiPausePlanterHealAt = 0;
      if (window.KotobaRpg && window.KotobaRpg.setBuffClockPaused) {
        window.KotobaRpg.setBuffClockPaused(false, nowMs);
      }
    }
  }
  function syncUiPause(paused) { syncPauseReason('ui', paused); }
  // Cycle 236: hidden page = paused world, so the buff/planter
  // wall clocks freeze too. pageshow re-syncs after a bfcache
  // restore where visibility may already read visible.
  document.addEventListener('visibilitychange', () => {
    syncPauseReason('hidden', document.visibilityState === 'hidden');
  });
  window.addEventListener('pageshow', () => {
    syncPauseReason('hidden', document.visibilityState === 'hidden');
  });

  function tick(now) {
    requestAnimationFrame(tick);
    const frameMs = now - lastTime;
    const rawDt = Math.min(0.05, frameMs / 1000);
    lastTime = now;
    state.frames++;
    const uiPaused = isUiPauseOpen();
    syncUiPause(uiPaused);
    updateHudChrome(now, uiPaused);
    if (uiPaused) {
      // Cycle 241: skip rendering a world nobody can see behind
      // the full-cover phone sheet (see coveredRenderDecision).
      // Cycle 242: measure the cover at most twice a second and
      // keep covered frames out of adaptive-quality sampling.
      const phoneOpen = !!(phoneModal && !phoneModal.classList.contains('hidden'));
      if (!phoneOpen) {
        coverRatioCache = 0;
        coverMeasuredAt = -Infinity;
        coverMeasureInvalidated = true;
      } else if (coverMeasureDecision({
        phoneOpen, invalidated: coverMeasureInvalidated,
        nowMs: now, lastMeasuredAtMs: coverMeasuredAt,
      })) {
        coverMeasureInvalidated = false;
        coverMeasuredAt = now;
        coverMeasureCount++;
        coverRatioCache = 0;
        const frame = phoneModal.querySelector('.phone-frame');
        if (frame) {
          const r = frame.getBoundingClientRect();
          const area = window.innerWidth * window.innerHeight;
          if (area > 0) coverRatioCache = (r.width * r.height) / area;
        }
      }
      const coverRatio = coverRatioCache;
      if (frameQualitySampleDecision({
        covered: coverRatio >= 0.98, frameMs,
      })) sampleFrameQuality(frameMs, now);
      pollGamepad(0); // cycle 208: dt 0 = no camera while paused
      const skip = coveredRenderDecision({
        uiPaused: true,
        coverRatio,
        pendingCaptures: pendingSceneCaptures.length,
        sinceLastRenderMs: performance.now() - lastRenderAt,
      });
      if (!skip) renderScene();
      return;
    }
    if (frameQualitySampleDecision({
      covered: false,
      ambient: state.dead || state.mode === 'title',
      frameMs,
    })) {
      sampleFrameQuality(frameMs, now);
    }
    pollGamepad(rawDt);
    // Adaptive BGM mood follows mode (cycle 11), checked ~2x/sec.
    // Paused frames skip this: the buff clock is frozen (236) and
    // the mood cannot change while a reading layer is open.
    if (state.frames % 30 === 0 && state.mode !== 'title') {
      updateBuffHud(); checkQuestReadyAlerts();
      // Cycle 558: keep the quest pill fresh in villages/roads too.
      if (QUEST_PILL_MODES.has(state.mode) && state.mode !== 'world' && state.mode !== 'outskirts') {
        const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest
          ? window.KotobaRpg.getTrackedQuest() : null;
        updateQuestPill(tracked);
      }
    }
    if (state.frames % 30 === 0 && Sound.setMood) {
      const zDef = getZoneDef(state.mode);
      Sound.setMood((zDef && zDef.bgm) || 'explore');
    }
    updateTimeCycle(rawDt);
    updateRain(rawDt);
    fpsAccum += rawDt; fpsFrames++;
    if (fpsAccum >= 0.5) { state.fps = Math.round(fpsFrames / fpsAccum); fpsAccum = 0; fpsFrames = 0; }

    updateHitParticles(rawDt);
    updateVfx(rawDt);
    if (state.dead) {
      // Cycle 678: buffered presses must not survive death and
      // fire stale on respawn (consumption below never runs here).
      state.inputBuffer.attack = 0;
      state.inputBuffer.dash = 0;
      state.inputBuffer.jump = 0;
      // Cycle 243: frozen scene behind the death modal -- 1s
      // heartbeat render instead of full refresh (see
      // ambientRenderDecision).
      if (!ambientRenderDecision({
        dead: true,
        pendingCaptures: pendingSceneCaptures.length,
        sinceLastRenderMs: performance.now() - lastRenderAt,
      })) renderScene();
      return;
    }
    if (onboarding.labelEl && state.mode !== 'world') onboarding.labelEl.style.display = 'none';
    if (state.hitstop > 0 && !isMotionReduced()) { state.hitstop -= rawDt; renderScene(); return; }
    if (state.hitstop > 0) state.hitstop = 0;

    // 100ms input buffer consumption + combo-string window.
    if (state.player.slashComboWindow > 0) {
      state.player.slashComboWindow -= rawDt;
      if (state.player.slashComboWindow <= 0) state.player.slashCombo = 0;
    }
    if (state.inputBuffer.attack > 0) {
      state.inputBuffer.attack -= rawDt;
      if (state.player.slashTimer <= 0) { state.inputBuffer.attack = 0; performSlash(true); }
    }
    if (state.inputBuffer.dash > 0) {
      state.inputBuffer.dash -= rawDt;
      if (state.player.dashCd <= 0 && state.sp >= DASH_SP_COST) { state.inputBuffer.dash = 0; performDash(true); }
    }
    if (state.inputBuffer.jump > 0) {
      const jumpDecision = jumpBufferDecision(state.inputBuffer.jump,
        state.player.grounded, state.player.y, state.dead, isMoveActionMode());
      state.inputBuffer.jump -= rawDt;
      if (jumpDecision === 'fire') { state.inputBuffer.jump = 0; performJump(true); }
      else if (jumpDecision === 'drop') state.inputBuffer.jump = 0;
    }
    if (btnDash) btnDash.classList.toggle('cooling', state.player.dashCd > 0 || state.sp < DASH_SP_COST);

    if (state.boss.explainDwell > 0) state.boss.explainDwell = Math.max(0, state.boss.explainDwell - rawDt);
    const timeScale = (state.boss.parryActive || state.boss.explainDwell > 0) ? 0.30 : (state.chantActive ? 0.35 : (state.focusActive ? 0.35 : 1.0));
    updateChant(rawDt);
    const dt = rawDt * timeScale;
    state.time += dt;
    if (window.ShibuyaAssets && window.ShibuyaAssets.update) {
      window.ShibuyaAssets.update(dt, state.time);
    }

    if (state.comboTimer > 0) {
      state.comboTimer -= rawDt;
      if (state.comboTimer <= 0) { state.combo = 0; updateHudBars(); }
    }
    if (state.sp < state.maxSp) {
      state.sp = Math.min(state.maxSp, state.sp + rawDt * 14 * (state.spRegenMult || 1));
      setGauge(barSp, (state.sp / state.maxSp) * 100);
    }

    for (let i = state.fxRings.length - 1; i >= 0; i--) {
      const r = state.fxRings[i];
      r.life -= rawDt;
      const p = 1 - Math.max(0, r.life / r.maxLife);
      r.mesh.scale.setScalar(1 + p * r.maxScale);
      r.mat.opacity = (1 - p) * 0.9;
      if (r.life <= 0) { fxGroup.remove(r.mesh); state.fxRings.splice(i, 1); }
    }

    if (state.mode === 'title') {
      // Cycle 263: orbit angle advances only when motion is
      // allowed (see titleOrbitStep); reduced motion holds the
      // current framing instead of circling the plaza.
      titleOrbitAngle = titleOrbitStep(titleOrbitAngle, rawDt, isMotionReduced());
      const ang = titleOrbitAngle;
      camera.position.set(Math.sin(ang) * 30, 22 + Math.sin(ang * 2) * 1.4, Math.cos(ang) * 30);
      camera.lookAt(0, 2.0, -2);
      hero.root.position.set(0, 0, 5);
      hero.root.rotation.y = Math.PI;
      shibaPet.root.visible = true;
      shibaPet.root.position.set(1.25, 0, 5.4);
      shibaPet.root.rotation.y = Math.PI - 0.25;
      shibaPet.tailGroup.rotation.z = Math.sin(state.time * 9) * 0.35;
      if (window.ShibuyaProps) window.ShibuyaProps.update(dt, state.time, { x: 0, z: 5 });
    } else if (state.mode === 'world' || state.mode === 'boss') {
      updatePlayerMovement(dt);
      if (state.mode === 'world') { updateWorldMode(dt); updateOnboarding(dt); }
      else updateBossMode(dt, rawDt);
      updateThirdPersonCamera(rawDt);
      if (minimapDue()) drawMinimap();
      // Keep quest pill progress/distance fresh while walking (0.5s).
      if (state.mode === 'world' && state.time - questPillAt > 0.5) {
        questPillAt = state.time;
        const tracked = window.KotobaRpg && window.KotobaRpg.getTrackedQuest ? window.KotobaRpg.getTrackedQuest() : null;
        if (tracked || state.arena.active || nextMainQuest()) updateQuestPill(tracked);
      }
    } else if (state.mode === 'outskirts' && window.ShibuyaOutskirts) {
      if (state.time - questHlAt > 1.0) {
        questHlAt = state.time;
        syncOutskirtsQuestHighlight();
        const trackedQ = window.KotobaRpg && window.KotobaRpg.getTrackedQuest ? window.KotobaRpg.getTrackedQuest() : null;
        if (trackedQ) updateQuestPill(trackedQ);
      }
      updatePlayerMovement(dt);
      const outRes = window.ShibuyaOutskirts.update(dt, state.time, state.player, petPos, projectToScreen, {
        onPlayerDamage: (dmg, src) => applyRpgDamage(dmg, src),
        onGather: (item, nx, nz, qty, golden) => {
          spawnGoldenGatherVfx(golden, qty, nx, nz);
          spawnFloatingText(new THREE.Vector3(state.player.x, 2.2, state.player.z), qty > 0 ? `+${qty} ${item.nameJa}` : item.nameJa, 'break');
          showToast(qty === 0 ? `오늘 ${item.nameKo} 채집 보상은 다 받았어요. 내일 다시 와요.`
            : `${qty > 1 ? '황금 채집! ' : '자동 채집! '}${item.nameJa}(${item.reading}) = ${item.nameKo} ×${qty}`, 1500, {
            priority: 'normal', combat: true, kind: 'loot',
            prefix: qty === 0 ? '채집 보상 완료' : '채집 획득!', label: `${item.nameJa}(${item.nameKo})`, qty: qty || 0
          });
          updateHudBars();
        },
        onPickup: (yen, itemId) => {
          Sound.reward();
          if (yen && Study) {
            Study.profile.yen += yen;
            Study.saveProfile();
            spawnFloatingText(new THREE.Vector3(state.player.x, 2.1, state.player.z), `+¥${yen}`, 'crit');
          }
          if (itemId && window.KotobaRpg) {
            window.KotobaRpg.recordGather(itemId, 1);
            const it = window.KotobaRpgData && window.KotobaRpgData.ITEMS[itemId];
            if (it) Sound.playItemVoice(itemId, 'pickup', it.reading || it.nameJa);
            if (it) {
              spawnFloatingText(new THREE.Vector3(state.player.x, 2.5, state.player.z), `+1 ${it.nameJa}`, 'break');
              showToast(`전리품 획득! ${it.nameJa}(${it.nameKo})${yen ? ` +¥${yen}` : ''}`, 1500, {
                priority: 'normal', combat: true, kind: 'loot',
                prefix: '전리품 획득!', label: `${it.nameJa}(${it.nameKo})`, yen: yen || 0
              });
            }
          }
          updateHudBars();
        }
      });
      state.nearestInteract = outRes.nearest;
      if (outRes.nearest) {
        btnContext.classList.remove('hidden');
        setCtxLabel(outRes.nearest.jpLabel, outRes.nearest.subLabel);
      } else {
        btnContext.classList.add('hidden');
      }
      updateThirdPersonCamera(rawDt);
      if (window.ShibuyaOutskirts.drawMinimap && minimapDue()) {
        window.ShibuyaOutskirts.drawMinimap(minimapCtx, minimapCanvas.width, minimapCanvas.height, state.player, state.cam.yaw);
      }
    } else if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
      updatePlayerMovement(dt);
      if (state.boss.parryActive) {
        const maxT = state.boss.parryMaxCountdown || 5.0;
        state.boss.parryCountdown -= rawDt; state.boss.parryElapsed = (state.boss.parryElapsed || 0) + rawDt;
        parryTimeNum.textContent = Math.max(0, state.boss.parryCountdown).toFixed(1) + 's';
        parryRing.style.strokeDashoffset = String(176 * (1 - Math.max(0, state.boss.parryCountdown) / maxT));
        if (state.boss.parryCountdown <= 0) resolveParry(false);
      }
      const dngRes = window.ShibuyaDungeon.update(dt, state.time, state.player, petPos, projectToScreen, {
        onPlayerDamage: (dmg, src) => applyRpgDamage(dmg, src),
        onPlayerSlow: (slowPct, slowSec) => {
          // Strongest slow wins; refresh duration. Applied in updatePlayerMovement.
          if (slowPct >= state.player.slowPct || state.player.slowTimer <= 0) state.player.slowPct = slowPct;
          state.player.slowTimer = Math.max(state.player.slowTimer, slowSec);
        },
        onDogHeal: (amt) => {
          if (state.hp < state.maxHp) {
            state.hp = Math.min(state.maxHp, state.hp + amt);
            spawnFloatingText(new THREE.Vector3(petPos.x, 1.4, petPos.z), `포메 응원 +${amt} HP!`, 'break');
            updateHudBars();
          }
        },
        onTriggerBossParry: () => {
          if (!state.boss.parryActive) triggerBossParry();
        },
        onBossPhase: (def) => {
          state.shake = 0.55;
          Sound.kanjiBreak();
          showToast(`${def.nameJa} 페이즈 2! 패턴이 거세지고 부하를 부른다!`, 3600);
        },
        onPickup: (yen, itemId) => {
          Sound.reward();
          if (yen && Study) {
            Study.profile.yen += yen;
            Study.saveProfile();
            spawnFloatingText(new THREE.Vector3(state.player.x, 2.1, state.player.z), `+¥${yen}`, 'crit');
          }
          if (itemId && window.KotobaRpg) {
            window.KotobaRpg.recordGather(itemId, 1);
            const it = window.KotobaRpgData && window.KotobaRpgData.ITEMS[itemId];
            if (it) Sound.playItemVoice(itemId, 'pickup', it.reading || it.nameJa);
            if (it) {
              spawnFloatingText(new THREE.Vector3(state.player.x, 2.5, state.player.z), `+1 ${it.nameJa}`, 'break');
              showToast(`드롭 획득! ${it.nameJa}(${it.nameKo})${yen ? ` +¥${yen}` : ''}`, 1500, {
                priority: 'normal', combat: true, kind: 'loot',
                prefix: '드롭 획득!', label: `${it.nameJa}(${it.nameKo})`, yen: yen || 0
              });
            }
          }
          updateHudBars();
        }
      });
      if (dngRes.boss) {
        state.dungeonBossPos = { x: dngRes.boss.x, z: dngRes.boss.z };
        bossHud.classList.remove('hidden');
        bossTagEl.textContent = dngRes.boss.staggeredTimer > 0 ? 'STAGGER!'
          : dngRes.boss.bossPhase === 2 ? `BOSS ${dngRes.floor}F · PHASE 2` : `BOSS ${dngRes.floor}F`;
        bossNameEl.textContent = `${dngRes.boss.def.nameJa} (${dngRes.boss.def.nameKo})`;
        bossWeakEl.textContent = `弱: ${dngRes.boss.weakEl.kanji}`;
        setGauge(bossHpFill, (dngRes.boss.hp / dngRes.boss.maxHp) * 100);
        setGauge(bossStaggerFill, dngRes.boss.stagger);
      }
      if (dngRes.objective && dngRes.objective !== dungeonObjectiveShown) {
        dungeonObjectiveShown = dngRes.objective;
        hudQuestText.textContent = dngRes.objective;
      }
      state.nearestInteract = dngRes.nearest;
      if (dngRes.nearest) {
        btnContext.classList.remove('hidden');
        setCtxLabel(dngRes.nearest.jpLabel, dngRes.nearest.subLabel);
      } else {
        btnContext.classList.add('hidden');
      }
      updateThirdPersonCamera(rawDt);
      if (window.ShibuyaDungeon.drawMinimap && minimapDue()) {
        window.ShibuyaDungeon.drawMinimap(minimapCtx, minimapCanvas.width, minimapCanvas.height, state.player, state.cam.yaw);
      }
    } else if (state.mode === 'interior') {
      updatePlayerMovement(dt);
      updateInteriorMode(dt);
      const ic = state.interiorCam;
      const targetX = state.player.x * 0.65;
      const targetZ = state.player.z * 0.65 - 0.6;
      const hDir = Math.cos(ic.pitch);
      const vDir = Math.sin(ic.pitch);
      const desiredCam = new THREE.Vector3(
        targetX + Math.sin(ic.yaw) * hDir * ic.dist,
        Math.max(2.6, 1.35 + vDir * ic.dist),
        targetZ + Math.cos(ic.yaw) * hDir * ic.dist
      );
      camera.position.lerp(desiredCam, rateDampFactor(8.5, rawDt));
      camera.lookAt(targetX, 1.35, targetZ);
      if (window.ShibuyaInteriors && window.ShibuyaInteriors.updateWallCutaway) {
        window.ShibuyaInteriors.updateWallCutaway(camera.position);
      }
    } else if (state.mode === 'dialogue') {
      const it = state.activeDlg;
      if (it && it.kind === 'osm_npc') {
        const dx = state.player.x - it.x;
        const dz = state.player.z - it.z;
        const len = Math.hypot(dx, dz) || 1;
        let camX = it.x + (dx / len) * 3.4 - (dz / len) * 1.1;
        let camZ = it.z + (dz / len) * 3.4 + (dx / len) * 1.1;
        if (state.prevMode === 'interior') {
          camX = Math.max(-7.2, Math.min(7.2, camX));
          camZ = Math.max(-4.5, Math.min(8.5, camZ));
        }
        camera.position.lerp(dialogueCamTarget.set(camX, 2.05, camZ), dampFactor(0.18, rawDt));
        camera.lookAt(it.x, 1.55, it.z);
      } else if (it && it.kind === 'npc' && !it.onboardingNpc) {
        // True Cinematic Close-up OTS Framing on Ramen Taisho & Counter Bowls
        camera.position.lerp(dialogueCamTarget.set(-13.0, 2.15, 14.0), dampFactor(0.2, rawDt));
        camera.lookAt(-15.5, 1.95, 16.5);
      } else if (it) {
        camera.position.lerp(dialogueCamTarget.set(it.x - 4, 3.2, it.z + 5), dampFactor(0.14, rawDt));
        camera.lookAt(it.x, 4.0, it.z);
      }
    } else if (state.mode === 'purge') {
      updatePurgeMode(dt, rawDt);
    } else {
      const zSys = getCustomZoneSystem(state.mode);
      if (zSys && typeof zSys.update === 'function') {
        updatePlayerMovement(dt);
        const zRes = zSys.update(dt, state.time, state.player, petPos, projectToScreen, {
          timeMode: currentTimeMode,
          weather: currentWeather,
          season: seasonState
        }) || {};
        state.nearestInteract = zRes.nearest || null;
        if (zRes.nearest) {
          btnContext.classList.remove('hidden');
          setCtxLabel(zRes.nearest.jpLabel, zRes.nearest.subLabel);
        } else {
          btnContext.classList.add('hidden');
        }
        updateThirdPersonCamera(rawDt);
        if (zSys.drawMinimap && minimapDue()) {
          zSys.drawMinimap(minimapCtx, minimapCanvas.width, minimapCanvas.height, state.player, state.cam.yaw);
        }
      }
    }

    if (state.mode === 'world' || state.mode === 'outskirts'
      || state.mode === 'dungeon' || state.mode === 'interior') {
      declutterWorldLabels();
    } else {
      const activeDefForDeclutter = getZoneDef(state.mode);
      if (activeDefForDeclutter && activeDefForDeclutter.playable
        && (activeDefForDeclutter.kind === 'city' || activeDefForDeclutter.kind === 'field')) {
        declutterWorldLabels();
      }
    }
    // Cycle 243: title orbit capped at ~30fps (see
    // ambientRenderDecision); gameplay renders every frame.
    if (!ambientRenderDecision({
      title: state.mode === 'title',
      pendingCaptures: pendingSceneCaptures.length,
      sinceLastRenderMs: performance.now() - lastRenderAt,
    })) renderScene();
  }

  function updatePlayerMovement(dt) {
    let ix = state.joy.x + state.pad.x, iy = state.joy.y + state.pad.y;
    if (state.keys.KeyA || state.keys.ArrowLeft) ix -= 1;
    if (state.keys.KeyD || state.keys.ArrowRight) ix += 1;
    if (state.keys.KeyW || state.keys.ArrowUp) iy -= 1;
    if (state.keys.KeyS || state.keys.ArrowDown) iy += 1;

    const mag = Math.min(1, Math.hypot(ix, iy));
    state.moveInput.mag = mag;
    state.moveInput.ix = ix;
    state.moveInput.iy = iy;
    if (state.player.dashCd > 0) state.player.dashCd -= dt;
    if (state.player.invuln > 0) state.player.invuln -= dt;

    // Handle cozy bench/chair seated pose (movement or dash automatically stands up!)
    if (state.player.seated) {
      if (mag > 0.14 || state.player.dashTimer > 0) {
        standUpFromSeat();
      } else {
        const seat = state.player.seated;
        state.player.x = seat.x;
        state.player.z = seat.z;
        state.player.yaw = seat.yaw || 0;
        const rested = seatedHealStep(state.hp, state.maxHp, state.seatHealBudget || 0, dt);
        state.hp = rested.hp;
        state.seatHealBudget = rested.budget;
        if (state.sp < state.maxSp) state.sp = Math.min(state.maxSp, state.sp + dt * 8 * (state.spRegenMult || 1));
        hero.root.position.set(seat.x, -0.14, seat.z);
        hero.root.rotation.y = seat.yaw || 0;
        hero.root.rotation.x = 0;
        hero.leftLeg.position.set(-0.2, 0.58, 0.28);
        hero.rightLeg.position.set(0.2, 0.58, 0.28);
        hero.leftLeg.rotation.x = -1.42;
        hero.rightLeg.rotation.x = -1.42;
        hero.scarfSegs.forEach((seg, idx) => {
          seg.rotation.y = Math.sin(state.time * 4 - idx * 0.7) * 0.12;
          seg.rotation.x = 0.08;
        });
        hero.drone.position.y = 2.05 + Math.sin(state.time * 3.2) * 0.14;
        hero.drone.rotation.y += dt * 1.4;
        if (shibaPet && shibaPet.root.visible) {
          const sx = seat.x + Math.cos(seat.yaw || 0) * 1.25 + Math.sin(seat.yaw || 0) * 0.55;
          const sz = seat.z - Math.sin(seat.yaw || 0) * 1.25 + Math.cos(seat.yaw || 0) * 0.55;
          petPos.x += (sx - petPos.x) * rateDampFactor(4.5, dt);
          petPos.z += (sz - petPos.z) * rateDampFactor(4.5, dt);
          shibaPet.root.position.set(petPos.x, petPos.y || 0, petPos.z);
          shibaPet.root.rotation.y = seat.yaw || 0;
          shibaPet.tailGroup.rotation.z = Math.sin(state.time * 8) * 0.35;
        }
        return;
      }
    }

    // Sprint (cycle 14): full joystick tilt, or Shift held on keyboard
    // (tap Shift still dashes). Hysteresis thresholds stop flicker;
    // blend smooths the speed/FOV transition.
    const shiftHeld = !!(state.keys.ShiftLeft || state.keys.ShiftRight);
    const sprintMag = state.joy.active
      ? Math.hypot(state.joy.x, state.joy.y)
      : (state.pad.mag > 0 ? state.pad.mag
        : (shiftHeld && mag > 0.08 ? 1 : mag * 0.85));
    state.player.sprint = mag > 0.08 ? sprintNext(state.player.sprint, sprintMag) : false;
    state.player.sprintBlend += ((state.player.sprint ? 1 : 0) - state.player.sprintBlend) * rateDampFactor(5, dt);
    if (joyBase) joyBase.classList.toggle('sprinting', state.player.sprintBlend > 0.5);

    let speed = state.mode === 'interior' ? 7.6 : (useOsmWorld ? 13.8 : 9.4);
    const dashing = state.player.dashTimer > 0;
    if (dashing) {
      state.player.dashTimer -= dt;
      speed = state.mode === 'interior' ? 13.0 : (state.mode === 'dungeon' || state.mode === 'outskirts') ? 19.0 : 21.0;
      if (state.frames % 3 === 0) spawnHitParticles(state.player.x, 0.7, state.player.z, 0xa78bfa, 3, 1.2);
    } else {
      speed *= 1 + 0.22 * state.player.sprintBlend;
    }
    state.cam.targetFov = motionFovTarget(54, dashing ? 60 : 54 + 3 * state.player.sprintBlend, isMotionReduced());
    if (state.player.slowTimer > 0) {
      state.player.slowTimer -= dt;
      if (!dashing) speed *= Math.max(0.2, 1 - state.player.slowPct / 100);
      if (state.player.slowTimer <= 0) state.player.slowPct = 0;
    }
    const actualSpeed = speed * (dashing ? 1 : mag);

    if (mag > 0.08 || state.player.dashTimer > 0) {
      const activeCamYaw = state.mode === 'interior' ? state.interiorCam.yaw : state.cam.yaw;
      const sinY = Math.sin(activeCamYaw), cosY = Math.cos(activeCamYaw);
      let moveX = ix * cosY + iy * sinY;
      let moveZ = -ix * sinY + iy * cosY;
      if (dashing) {
        moveX = state.player.dashDirX; moveZ = state.player.dashDirZ;
      } else if (mag <= 0.08) {
        moveX = Math.sin(state.player.yaw); moveZ = Math.cos(state.player.yaw);
      } else {
        const n = Math.hypot(moveX, moveZ) || 1;
        moveX /= n; moveZ /= n;
        const targetYaw = Math.atan2(moveX, moveZ);
        let diff = targetYaw - state.player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        state.player.yaw += diff * rateDampFactor(14, dt);
      }

      const step = speed * dt * (state.player.dashTimer > 0 ? 1 : mag);
      if (state.mode === 'interior' && window.ShibuyaInteriors) {
        const res = window.ShibuyaInteriors.resolveInteriorCollision(
          state.player.x + moveX * step, state.player.z + moveZ * step,
          state.player.x, state.player.z
        );
        state.player.x = res.x; state.player.z = res.z;
      } else if (state.mode === 'outskirts' && window.ShibuyaOutskirts) {
        const res = window.ShibuyaOutskirts.resolveCollision(
          state.player.x + moveX * step, state.player.z + moveZ * step,
          undefined, { x: state.player.x, z: state.player.z }
        );
        state.player.x = res.x; state.player.z = res.z;
      } else if (state.mode === 'dungeon' && window.ShibuyaDungeon) {
        const res = window.ShibuyaDungeon.resolveCollision(state.player.x + moveX * step, state.player.z + moveZ * step);
        state.player.x = res.x; state.player.z = res.z;
      } else if (getCustomZoneSystem(state.mode) && getCustomZoneSystem(state.mode).resolveCollision) {
        const res = getCustomZoneSystem(state.mode).resolveCollision(state.player.x + moveX * step, state.player.z + moveZ * step);
        state.player.x = res.x; state.player.z = res.z;
      } else if (state.mode === 'world') {
        // Substep (<=0.4m, so dash cannot tunnel thin shopfronts/props)
        // with axis separation for wall sliding.
        const subSteps = Math.max(1, Math.ceil(step / 0.4));
        for (let si = 0; si < subSteps; si++) {
          const px = state.player.x, pz = state.player.z;
          const resX = resolveWorldCollision(px + (moveX * step) / subSteps, pz, { x: px, z: pz });
          state.player.x = resX.x;
          const resZ = resolveWorldCollision(state.player.x, pz + (moveZ * step) / subSteps,
            { x: state.player.x, z: pz });
          state.player.z = resZ.z;
        }
      } else {
        let nx = state.player.x + moveX * step, nz = state.player.z + moveZ * step;
        const d = Math.hypot(nx, nz);
        if (d > 21) { nx = (nx / d) * 21; nz = (nz / d) * 21; }
        state.player.x = nx; state.player.z = nz;
      }
      // Phase rate + leg amplitude follow actual ground speed.
      state.player.walkPhase += dt * walkPhaseRate(actualSpeed);
      state.player.animAmp += (walkAmplitude(actualSpeed) - state.player.animAmp) * rateDampFactor(8, dt);
    } else {
      // Idle: decay amplitude, keep phase (no leg snap toward zero).
      state.player.animAmp += (0 - state.player.animAmp) * rateDampFactor(8, dt);
    }

    // Vertical jump gravity physics for player & synchronized mini-hop for dog companion!
    if (!state.player.grounded || state.player.y > 0 || state.player.vy > 0) {
      state.player.vy -= 23.0 * dt;
      state.player.y += state.player.vy * dt;
      if (state.player.y <= 0) {
        state.player.y = 0;
        state.player.vy = 0;
        state.player.grounded = true;
        spawnShockRing(new THREE.Vector3(state.player.x, 0.1, state.player.z), 0xffffff, 1.6);
      }
    }
    if (petPos.y > 0 || petPos.vy > 0) {
      petPos.vy -= 20.0 * dt;
      petPos.y += petPos.vy * dt;
      if (petPos.y <= 0) { petPos.y = 0; petPos.vy = 0; }
    }

    const bob = state.player.grounded ? Math.abs(Math.sin(state.player.walkPhase)) * 0.06 * (state.player.animAmp / 0.65) : 0;
    hero.root.position.set(state.player.x, state.player.y + bob, state.player.z);
    hero.root.rotation.y = state.player.yaw;
    hero.root.rotation.x = 0.05 * state.player.sprintBlend;
    if (state.player.y > 0.05) {
      hero.leftLeg.rotation.x = 0.48;
      hero.rightLeg.rotation.x = -0.38;
    } else {
      hero.leftLeg.rotation.x = Math.sin(state.player.walkPhase) * state.player.animAmp;
      hero.rightLeg.rotation.x = -Math.sin(state.player.walkPhase) * state.player.animAmp;
    }
    hero.scarfSegs.forEach((seg, idx) => {
      seg.rotation.y = Math.sin(state.time * 7 - idx * 0.9) * 0.25;
      seg.rotation.x = 0.15 + Math.cos(state.time * 6 - idx) * 0.12;
    });
    hero.drone.position.y = 2.05 + Math.sin(state.time * 3.2) * 0.16;
    hero.drone.rotation.y += dt * 1.8;

    // 3D Shiba Companion ("왕왕이") smoothly trots beside the player — or lunges in combat!
    if (shibaPet && shibaPet.root.visible) {
      const isCombatActive = state.mode === 'outskirts' || state.mode === 'dungeon' || state.mode === 'boss' || (state.mode === 'world' && state.enemies.length > 0);
      const petRes = window.ShibuyaPet
        ? window.ShibuyaPet.update(dt, state.time, petPos, shibaPet, projectToScreen, isCombatActive, getPetCombatHooks())
        : { overridingPos: false, commandCd: 0 };

      if (btnPetAtk && petAtkSub) {
        if (petRes.commandCd > 0.05) {
          btnPetAtk.classList.add('cooling');
          petAtkSub.textContent = Math.ceil(petRes.commandCd) + 's';
        } else {
          btnPetAtk.classList.remove('cooling');
          petAtkSub.textContent = 'PET';
        }
      }

      if (!petRes.overridingPos) {
        const sideX = state.player.x + Math.cos(state.player.yaw) * 1.35 - Math.sin(state.player.yaw) * 0.9;
        const sideZ = state.player.z - Math.sin(state.player.yaw) * 1.35 - Math.cos(state.player.yaw) * 0.9;
        const pdx = sideX - petPos.x;
        const pdz = sideZ - petPos.z;
        const pDist = Math.hypot(pdx, pdz);
        if (pDist > 16) {
          petPos.x = sideX;
          petPos.z = sideZ;
        } else if (pDist > 0.25) {
          const moveStep = Math.min(pDist, Math.max(4.5, pDist * 4.2) * dt);
          petPos.x += (pdx / pDist) * moveStep;
          petPos.z += (pdz / pDist) * moveStep;
          const targetYaw = Math.atan2(pdx, pdz);
          let dYaw = targetYaw - petPos.yaw;
          while (dYaw > Math.PI) dYaw -= Math.PI * 2;
          while (dYaw < -Math.PI) dYaw += Math.PI * 2;
          petPos.yaw += dYaw * rateDampFactor(10, dt);
          petPos.trotPhase += dt * 16;
        } else {
          petPos.trotPhase *= decayFactor(0.85, dt);
        }
        shibaPet.root.position.set(petPos.x, petPos.y || 0, petPos.z);
        shibaPet.root.rotation.y = petPos.yaw;
      } else {
        petPos.trotPhase += dt * 26;
      }
      let joyHop = 0;
      if (petJoyTimer > 0) {
        petJoyTimer = Math.max(0, petJoyTimer - dt);
        joyHop = Math.abs(Math.sin(petJoyTimer * 12)) * 0.45;
      }
      shibaPet.bodyGroup.position.y = 0.44 + Math.abs(Math.sin(petPos.trotPhase)) * 0.08 + joyHop;
      shibaPet.tailGroup.rotation.z = Math.sin(state.time * (petJoyTimer > 0 ? 22 : 10)) * 0.42;
      shibaPet.headGroup.rotation.z = Math.sin(state.time * 2.8) * 0.08;
      if (shibaPet.legs && shibaPet.legs.length === 4) {
        const s = Math.sin(petPos.trotPhase) * 0.55;
        shibaPet.legs[0].rotation.x = s;
        shibaPet.legs[1].rotation.x = -s;
        shibaPet.legs[2].rotation.x = -s;
        shibaPet.legs[3].rotation.x = s;
      }
    }

    if (state.player.slashTimer > 0) {
      state.player.slashTimer -= dt;
      const p = Math.min(1, 1 - state.player.slashTimer / (state.player.slashAnimDur || 0.32));
      hero.weaponPivot.rotation.y = -1.4 + p * 2.8;
      hero.slashArcMat.opacity = Math.max(0, (1 - p) * 0.88);
    } else {
      hero.weaponPivot.rotation.y *= decayFactor(0.82, dt);
      hero.slashArcMat.opacity = 0;
    }
  }

  function updateWorldMode(dt) {
    state.enemies.forEach((e) => {
      e.model.body.rotation.y += dt * 1.5;
      e.model.ring.rotation.z += dt * 2.4;
      e.model.group.position.y = Math.sin(state.time * 3 + e.x) * 0.18;

      const dx = state.player.x - e.x, dz = state.player.z - e.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 18 && dist > 2.6) {
        e.x += (dx / dist) * 2.5 * dt;
        e.z += (dz / dist) * 2.5 * dt;
        e.model.group.position.x = e.x;
        e.model.group.position.z = e.z;
        e.model.group.lookAt(state.player.x, 0, state.player.z);
      }

      e.atkCd -= dt;
      if (dist < 11 && e.atkCd <= 0) {
        e.atkCd = 3.0;
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: (e.elementEl || e.weakEl).color }));
        orb.position.set(e.x, 1.3, e.z);
        worldGroup.add(orb);
        state.projectiles.push({ mesh: orb, vx: (dx / Math.max(0.1, dist)) * 8.5, vz: (dz / Math.max(0.1, dist)) * 8.5, life: 2.4 });
      }
    });

    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.mesh.position.x += pr.vx * dt;
      pr.mesh.position.z += pr.vz * dt;
      pr.life -= dt;
      if (Math.hypot(pr.mesh.position.x - state.player.x, pr.mesh.position.z - state.player.z) < 1.0 && state.player.invuln <= 0) {
        applyRpgDamage(10 * enemyScale().atkMult, 'モジバケ');
        pr.life = 0;
      }
      if (pr.life <= 0) { worldGroup.remove(pr.mesh); state.projectiles.splice(i, 1); }
    }

    let nearest = null, bestD = 7.2;
    const markerCands = [];
    const spotsList = useOsmWorld ? specialWorldSpots : Data.interactables;
    spotsList.forEach((it) => {
      const d = Math.hypot(it.x - state.player.x, it.z - state.player.z);
      if (d < bestD) { bestD = d; nearest = it; }
      const el = markerEls[it.id];
      if (!el) return;
      if (d < 30) {
        const p = projectToScreen(new THREE.Vector3(it.x, 3.6, it.z));
        el.classList.toggle('marker-far', d >= 13);
        if (p.visible) { el.style.display = 'block'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; markerCands.push({ el, d, x: p.x, y: p.y, far: d >= 13 }); }
        else el.style.display = 'none';
      } else el.style.display = 'none';
    });

    if (useOsmWorld && window.ShibuyaProps) {
      window.ShibuyaProps.update(dt, state.time, state.player, projectToScreen);
    }

    if (useOsmWorld && window.ShibuyaNpcs) {
      const npcRes = window.ShibuyaNpcs.update(dt, state.time, state.player, projectToScreen, false);
      if (npcRes.nearest) {
        const nd = Math.hypot(npcRes.nearest.x - state.player.x, npcRes.nearest.z - state.player.z);
        if (nd < bestD) {
          bestD = nd;
          nearest = npcRes.nearest;
        }
      }
      if (npcRes.nearestShop) {
        const sd = Math.hypot(npcRes.nearestShop.doorX - state.player.x, npcRes.nearestShop.doorZ - state.player.z);
        if (sd < bestD) {
          bestD = sd;
          nearest = { kind: 'shop_door', shop: npcRes.nearestShop };
        }
      }
      if (state.player.seated) {
        nearest = { kind: 'stand_up', jpLabel: '立つ', subLabel: '일어나기' };
      } else if (window.ShibuyaProps && window.ShibuyaProps.findNearestSeat) {
        const seatHit = window.ShibuyaProps.findNearestSeat(state.player.x, state.player.z, 3.0);
        if (seatHit && seatHit.dist < bestD) {
          bestD = seatHit.dist;
          nearest = { kind: 'seat', seat: seatHit.seat, jpLabel: '座る', subLabel: seatHit.seat.label };
        }
      }
      // Cycle 13: street furniture + landmark stamp spots join the
      // nearest-interact competition (seated state still wins outright).
      if (!state.player.seated && window.ShibuyaProps && window.ShibuyaProps.findNearestStreetProp) {
        const propHit = window.ShibuyaProps.findNearestStreetProp(state.player.x, state.player.z, 3.4);
        if (propHit && propHit.dist < bestD) {
          bestD = propHit.dist;
          nearest = { kind: 'street_prop', prop: propHit.prop, jpLabel: propHit.prop.jpLabel, subLabel: propHit.prop.subLabel };
        }
      }
      if (!state.player.seated) {
        for (const spot of cityStampSpots()) {
          const d = Math.hypot(spot.x - state.player.x, spot.z - state.player.z);
          const el = markerEls['stamp_' + spot.id];
          if (el) {
            if (d < 46) {
              const p = projectToScreen(new THREE.Vector3(spot.x, 4.2, spot.z));
              el.classList.toggle('marker-far', d >= 13);
              if (p.visible) { el.style.display = 'flex'; el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; markerCands.push({ el, d, x: p.x, y: p.y, far: d >= 13 }); }
              else el.style.display = 'none';
            } else el.style.display = 'none';
          }
          if (d < 7.0 && d < bestD) {
            bestD = d;
            nearest = { kind: 'stamp_spot', spot, jpLabel: '写真', subLabel: `${spot.nameJa} 도장 찍기` };
          }
        }
      }
      const wp = window.ShibuyaNpcs.getWaypoint();
      if (gpsBanner) {
        if (wp && npcRes.waypointDist !== null) {
          gpsBanner.classList.remove('hidden');
          const gpsHtml = `${ico('compass')} ${npcRes.waypointDist}m ${ico('chevron')} ${Study ? Study.escapeHtml(wp.name) : wp.name}`;
          if (gpsBannerText && gpsHtml !== gpsBannerCache) {
            gpsBannerCache = gpsHtml;
            gpsBannerText.innerHTML = gpsHtml;
          }
        } else {
          gpsBanner.classList.add('hidden');
          gpsBannerCache = '';
        }
      }
    }

    // Cycle 73 label declutter: near labels win; a label whose pill
    // would overlap a nearer one collapses to its far dot instead of
    // stacking unreadable text (capture: two pills merged at center).
    markerCands.sort((a, b) => a.d - b.d);
    const placedLabels = [];
    const candEls = new Set(markerCands.map((c) => c.el));
    document.querySelectorAll('.world-marker:not(.marker-far)').forEach((el) => {
      if (!candEls.has(el) && el.style.display !== 'none' && el.style.left) {
        placedLabels.push({ x: parseFloat(el.style.left), y: parseFloat(el.style.top) });
      }
    });
    for (const c of markerCands) {
      if (c.far) continue;
      const clash = placedLabels.some((q) => Math.abs(q.x - c.x) < 132 && Math.abs(q.y - c.y) < 36);
      if (clash) c.el.classList.add('marker-far');
      else placedLabels.push(c);
    }

    state.nearestInteract = nearest;
    if (nearest) {
      btnContext.classList.remove('hidden');
      if (nearest.kind === 'shop_door' && nearest.shop) {
        setCtxLabel(`${ico('door')} 입장`, nearest.shop.nameKo, true);
      } else if (nearest.refId) {
        setCtxLabel(nearest.completed ? '再会話' : '会話', `${nearest.name} (${nearest.title.slice(0, 10)})`);
      } else {
        setCtxLabel(nearest.jpLabel, nearest.subLabel);
      }
    } else btnContext.classList.add('hidden');
  }

  function updateInteriorMode(dt) {
    if (!window.ShibuyaInteriors) return;
    const res = window.ShibuyaInteriors.updateInterior(dt, state.time, state.player, projectToScreen, false);
    // Cycle 17 (P0): distance competition instead of the old fixed
    // "NPC first, else exit" order — otherwise the NPC's 3.8m radius
    // permanently shadows counter-side props. Seated still wins
    // outright (world pattern).
    let nearest = null;
    let bestD = Infinity;
    const consider = (dist, entry) => {
      if (dist !== null && dist !== undefined && dist < bestD) { bestD = dist; nearest = entry; }
    };
    if (state.player.seated) {
      nearest = { kind: 'stand_up', jpLabel: '立つ', subLabel: '일어나기' };
    } else {
      consider(res.propDist, res.nearestProp
        ? { kind: 'indoor_prop', prop: res.nearestProp, jpLabel: res.nearestProp.jpLabel, subLabel: res.nearestProp.subLabel }
        : null);
      consider(res.seatDist, res.nearestSeat
        ? { kind: 'seat', seat: res.nearestSeat, jpLabel: '座る', subLabel: res.nearestSeat.label }
        : null);
      consider(res.npcDist, res.nearestNpc);
      consider(res.nearExit ? res.exitDist : null, { kind: 'shop_exit', x: res.exitPos.x, z: res.exitPos.z });
    }
    state.nearestInteract = nearest;
    if (!nearest) {
      btnContext.classList.add('hidden');
    } else if (nearest.kind === 'shop_exit') {
      btnContext.classList.remove('hidden');
      setCtxLabel(`${ico('door')} 나가기`, state.shopReturn ? '마을 거리로' : '시부야 거리로', true);
    } else if (nearest.kind === 'village_shop_owner') {
      btnContext.classList.remove('hidden');
      const qt = questTalkFor(nearest);
      setCtxLabel(qt ? (qt.ready ? '報告' : '依頼') : '買い物',
        qt ? `${nearest.name} · ${qt.ready ? '보고하기' : '의뢰 대화'}` : `${nearest.name} · 상점 카운터 열기`);
    } else if (nearest.refId) {
      btnContext.classList.remove('hidden');
      const qt = questTalkFor(nearest);
      if (qt) setCtxLabel(qt.ready ? '報告' : '依頼', `${nearest.name} · ${qt.ready ? '보고하기' : '의뢰 대화'}`);
      else setCtxLabel(nearest.completed ? '再会話' : '会話', `${nearest.name} (${nearest.title.slice(0, 10)})`);
    } else {
      btnContext.classList.remove('hidden');
      setCtxLabel(nearest.jpLabel, nearest.subLabel);
    }
  }

  function updatePurgeMode(dt, rawDt) {
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
    state.purge.timer = Math.max(0, state.purge.timer - rawDt);
    updatePurgeHud();
    // Cycle 31/671: timer expiry ends the run below the clear line.
    // A partial run claims only the bounded decay tier and preserves
    // today's full slot for an actual clear (waiting out the timer
    // after one voxel used to burn the full reward).
    if (state.purge.timer <= 0 && !state.purge.rewarded) {
      state.purge.rewarded = true;
      const ratio = state.purge.destroyed / Math.max(1, state.purge.totalVoxels);
      if (ratio > 0 && Study) {
        const purgePlan = Study.claimPurgePartialReward
          ? Study.claimPurgePartialReward(ratio)
          : { tier: 'decay', reward: { xp: Math.max(1, Math.round(5 * ratio)) }, fullPreserved: true };
        const r = Study.awardReward(purgePlan.reward);
        handleStudyReward(r, purgePlan.tier === 'none'
          ? `시간 종료! 봉인 ${Math.round(ratio * 100)}% 파괴 (오늘 봉인 감쇠 보상은 다 받았어요${purgePlan.fullPreserved ? ' · 전액 보상은 정화 성공 시 받을 수 있어요' : ''})`
          : `시간 종료! 봉인 ${Math.round(ratio * 100)}% 파괴 — 감쇠 보상 +${r.xp} XP${purgePlan.fullPreserved ? ' · 전액 보상은 정화 성공 시 받을 수 있어요' : ''}`);
      } else {
        showToast('시간 종료! 봉인을 파괴하지 못했어요.');
      }
      schedulePurgeReturn();
    }

    camera.position.set(0, 3.4, 3.6);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = state.purge.yaw;
    camera.rotation.x = state.purge.pitch;
    camera.rotation.z = 0;

    if (state.purge.recoil > 0) state.purge.recoil = Math.max(0, state.purge.recoil - rawDt * 1.4);
    gauntlet.group.position.set(0.42, -0.32 + Math.sin(state.time * 3) * 0.012, -0.76 + state.purge.recoil);
    gauntlet.ring.rotation.z += rawDt * 3.2;
    const slot = Data.purgeSlots[state.selectedPurgeIdx];
    gauntlet.core.material.color.setHex(slot.color);

    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(0, 0.06), camera);
    const aliveMeshes = state.purge.voxels.filter((v) => v.alive).map((v) => v.mesh);
    const hits = ray.intersectObjects(aliveMeshes, false);
    purgeCrosshair.classList.toggle('locked', hits.length > 0);
    chLockLabel.textContent = hits.length > 0 ? `LOCK: 閉 [${slot.kanji}]` : `READY [${slot.kanji}]`;

    for (let i = state.purge.bolts.length - 1; i >= 0; i--) {
      const b = state.purge.bolts[i];
      b.mesh.position.addScaledVector(b.dir, b.speed * rawDt);
      b.life -= rawDt;
      let hit = false;
      for (const v of state.purge.voxels) {
        if (v.alive && v.mesh.position.distanceTo(b.mesh.position) < 1.25) {
          shatterVoxelsAt(b.mesh.position.clone(), b.radius, b.color);
          hit = true;
          break;
        }
      }
      if (hit || b.life <= 0) { purgeGroup.remove(b.mesh); state.purge.bolts.splice(i, 1); }
    }

    for (let i = state.purge.debris.length - 1; i >= 0; i--) {
      const d = state.purge.debris[i];
      d.vy -= 18 * rawDt;
      d.mesh.position.x += d.vx * rawDt;
      d.mesh.position.y += d.vy * rawDt;
      d.mesh.position.z += d.vz * rawDt;
      d.mesh.rotation.x += d.rx * rawDt;
      d.mesh.rotation.y += d.ry * rawDt;
      if (d.mesh.position.y < 0.45) {
        d.mesh.position.y = 0.45;
        d.vy = Math.abs(d.vy) * 0.42;
        d.vx *= 0.78; d.vz *= 0.78;
      }
      d.life -= rawDt;
      if (d.life <= 0) { purgeGroup.remove(d.mesh); state.purge.debris.splice(i, 1); }
    }
  }

  function updateBossMode(dt, rawDt) {
    Object.values(markerEls).forEach((el) => { el.style.display = 'none'; });
    const b = state.boss;
    if (!b.model) return;

    b.model.orbitGroup.rotation.y += dt * 1.15;
    b.model.heart.rotation.y += dt * 2.6;
    b.model.halo.rotation.z -= dt * 0.9;
    b.model.group.position.y = Math.sin(state.time * 2.2) * 0.4;
    b.model.group.lookAt(state.player.x, 0, state.player.z);

    if (b.staggeredTimer > 0) {
      b.staggeredTimer -= rawDt;
      if (b.staggeredTimer <= 0) {
        b.stagger = 0;
        b.weakIdx = (b.weakIdx + 1) % Data.elements.length;
        updateBossHud();
      }
    }

    if (b.phase === 1 && b.hp > 0 && b.hp <= b.maxHp * 0.5) {
      b.phase = 2;
      state.shake = 0.5;
      spawnShockRing(new THREE.Vector3(b.x, 2.0, b.z), 0xd96c75, 14.0);
      spawnFloatingText(new THREE.Vector3(b.x, 5.6, b.z), 'PHASE 2 — 言霊暴走!', 'break');
      showToast('보스 페이즈 2! 탄막이 거세지고 패링 주기가 짧아진다!');
      Sound.kanjiBreak();
    }
    if (b.parryActive) {
      const maxT = b.parryMaxCountdown || 5.0;
      b.parryCountdown -= rawDt; b.parryElapsed = (b.parryElapsed || 0) + rawDt;
      parryTimeNum.textContent = Math.max(0, b.parryCountdown).toFixed(1) + 's';
      parryRing.style.strokeDashoffset = String(176 * (1 - Math.max(0, b.parryCountdown) / maxT));
      if (b.parryCountdown <= 0) resolveParry(false);
    } else if (b.hp > 0 && b.staggeredTimer <= 0) {
      b.parryTimer -= rawDt;
      if (b.parryTimer <= 0) { b.parryTimer = b.phase === 2 ? 8.5 : 11.0; triggerBossParry(); }

      // Pattern rotation (cycle 6/9): radial ring -> aimed fan -> spiral,
      // each with a snapshot telegraph wind-up before it fires.
      // Each pattern asks for a different dodge (gap / sidestep / keep moving).
      const spawnBossOrb = (ang, speed, color) => {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8), new THREE.MeshBasicMaterial({ color: color || 0xd96c75 }));
        Toon.addOutline(orb, 1.16, 0x070a14);
        orb.position.set(b.x, 1.5, b.z);
        bossGroup.add(orb);
        b.orbs.push({ mesh: orb, vx: Math.cos(ang) * speed, vz: Math.sin(ang) * speed, life: 3.4 });
      };
      if (b.spiralLeft > 0) {
        b.spiralTimer -= dt;
        if (b.spiralTimer <= 0) {
          b.spiralTimer = 0.16;
          b.spiralLeft--;
          b.spiralAngle = (b.spiralAngle || 0) + 0.55;
          spawnBossOrb(b.spiralAngle, 8.6, 0x8fb4c2);
          spawnBossOrb(b.spiralAngle + Math.PI, 8.6, 0x8fb4c2);
        }
      }
      b.attackTimer -= dt;
      if (b.windup) {
        // Cycle 9: telegraph fills along the snapshot; fire from it.
        const w = b.windup;
        w.timer -= dt;
        showBossTelegraph(w, 1 - Math.max(0, w.timer) / w.total);
        if (w.timer <= 0) {
          b.windup = null;
          hideBossTelegraph();
          if (w.kind === 'radial') {
            for (let i = 0; i < w.count; i++) {
              const ang = (i / w.count) * Math.PI * 2 + w.offsetA;
              let da = Math.abs(ang - w.gapA) % (Math.PI * 2);
              if (da > Math.PI) da = Math.PI * 2 - da;
              if (da < 0.4) continue;
              spawnBossOrb(ang, w.speed);
            }
          } else if (w.kind === 'aimed') {
            for (let i = 0; i < w.shots; i++) {
              spawnBossOrb(w.baseA + (i - (w.shots - 1) / 2) * 0.2, 11.0, 0xffca28);
            }
            spawnFloatingText(new THREE.Vector3(b.x, 5.2, b.z), '照準!', 'break');
          } else {
            b.spiralLeft = w.count;
            b.spiralTimer = 0;
            b.spiralAngle = w.startAngle;
            spawnFloatingText(new THREE.Vector3(b.x, 5.2, b.z), '螺旋言霊!', 'break');
          }
        }
      } else if (b.attackTimer <= 0 && b.spiralLeft <= 0) {
        // Start the wind-up: snapshot everything the telegraph promises.
        // attackTimer keeps its old cadence value, now counted from
        // wind-up start, so the pattern rhythm is unchanged.
        const rotation = ['radial', 'aimed', 'spiral'];
        const kind = rotation[(b.patternIdx || 0) % rotation.length];
        b.patternIdx = (b.patternIdx || 0) + 1;
        if (kind === 'radial') {
          b.attackTimer = b.phase === 2 ? 1.9 : 2.6;
          b.windup = {
            kind, timer: 0.7, total: 0.7,
            count: b.phase === 2 ? 14 : 10,
            speed: b.phase === 2 ? 10.5 : 9.0,
            // Safe gap facing away from the player: always a readable lane.
            gapA: Math.atan2(b.z - state.player.z, b.x - state.player.x),
            offsetA: state.time
          };
        } else if (kind === 'aimed') {
          b.attackTimer = b.phase === 2 ? 1.7 : 2.3;
          b.windup = {
            kind, timer: 0.65, total: 0.65,
            shots: b.phase === 2 ? 7 : 5,
            baseA: Math.atan2(state.player.z - b.z, state.player.x - b.x)
          };
        } else {
          b.attackTimer = b.phase === 2 ? 2.2 : 3.0;
          b.windup = {
            kind, timer: 0.6, total: 0.6,
            count: b.phase === 2 ? 14 : 10,
            startAngle: b.spiralAngle || 0
          };
        }
        showBossTelegraph(b.windup, 0);
      }
    }

    for (let i = b.orbs.length - 1; i >= 0; i--) {
      const o = b.orbs[i];
      o.mesh.position.x += o.vx * dt;
      o.mesh.position.z += o.vz * dt;
      o.life -= dt;
      if (Math.hypot(o.mesh.position.x - state.player.x, o.mesh.position.z - state.player.z) < 1.15 && state.player.invuln <= 0) {
        applyRpgDamage(12 * enemyScale().atkMult, 'METRO OVERLORD');
        o.life = 0;
      }
      if (o.life <= 0) { bossGroup.remove(o.mesh); b.orbs.splice(i, 1); }
    }
  }

  let qaCameraOverride = null;

  // Camera auto-align (cycle 14): only while pushing mostly forward in
  // open exploration, after a sustained hold, and never during combat /
  // boss / dungeon / interior or right after a manual drag. Forward-only
  // avoids the spiral that camera-relative strafing would create.
  function updateCameraAutoAlign(dt) {
    const mi = state.moveInput;
    const eligible = controlsSettings.autoAlign
      && isOrbitCameraMode() && state.mode !== 'dungeon'
      && !state.camDrag.active && !pinch.active
      && performance.now() - lastCamDragAt > 3000
      && mi.mag > 0.35 && mi.iy < -0.5 && Math.abs(mi.ix) < 0.65
      && !(state.mode === 'world' && state.enemies.length > 0)
      && !state.chantActive && !state.player.seated
      && state.player.dashTimer <= 0;
    if (!eligible) { alignHoldTime = 0; return; }
    alignHoldTime += dt;
    if (alignHoldTime < 0.7) return;
    state.cam.yaw = autoAlignStep(state.cam.yaw, state.player.yaw + Math.PI, dt);
  }

  function updateThirdPersonCamera(rawDt) {
    if (qaCameraOverride) {
      camera.fov = qaCameraOverride.fov || 50;
      camera.updateProjectionMatrix();
      camera.position.set(qaCameraOverride.pos[0], qaCameraOverride.pos[1], qaCameraOverride.pos[2]);
      camera.lookAt(qaCameraOverride.lookAt[0], qaCameraOverride.lookAt[1], qaCameraOverride.lookAt[2]);
      return;
    }
    camera.fov += (state.cam.targetFov - camera.fov) * rateDampFactor(8, rawDt);
    camera.updateProjectionMatrix();

    let shakeX = 0, shakeY = 0;
    if (state.shake > 0) {
      state.shake = Math.max(0, state.shake - rawDt * 1.6);
      const shakeScale = motionShakeScale(isMotionReduced());
      shakeX = (Math.random() - 0.5) * state.shake * shakeScale;
      shakeY = (Math.random() - 0.5) * state.shake * shakeScale;
    }

    if (state.mode === 'boss') {
      // Heroic Low-Angle Boss Camera: Protagonist on Left, Towering Boss Center-Right
      const desired = new THREE.Vector3(state.player.x - 2.6, 2.75, state.player.z + 5.8);
      camera.position.lerp(desired, rateDampFactor(7, rawDt));
      camera.position.x += shakeX;
      camera.position.y += shakeY;
      camera.lookAt(state.boss.x + 0.6, 4.4, state.boss.z);
      return;
    }

    updateCameraAutoAlign(rawDt);
    const camRay = new THREE.Raycaster();
    const targetOrigin = new THREE.Vector3(state.player.x, 1.8, state.player.z);
    let dist = state.cam.dist;
    const hDir = Math.cos(state.cam.pitch);
    const vDir = Math.sin(state.cam.pitch);
    const rayDir = new THREE.Vector3(
      Math.sin(state.cam.yaw) * hDir,
      vDir,
      Math.cos(state.cam.yaw) * hDir
    ).normalize();

    if (useOsmWorld && window.ShibuyaMap && window.ShibuyaMap.getBuildingMeshes) {
      const bMeshes = window.ShibuyaMap.getBuildingMeshes();
      if (bMeshes && bMeshes.length) {
        camRay.set(targetOrigin, rayDir);
        camRay.far = dist;
        const hits = camRay.intersectObjects(bMeshes, false);
        if (hits.length > 0 && hits[0].distance < dist) {
          dist = Math.max(7.5, hits[0].distance - 1.3);
        }
      }
    }

    const desiredPos = targetOrigin.clone().addScaledVector(rayDir, dist);
    desiredPos.y = Math.max(5.5, desiredPos.y);

    camera.position.lerp(desiredPos, rateDampFactor(8.0, rawDt));
    camera.position.x += shakeX;
    camera.position.y += shakeY;
    if (state.mode === 'dungeon' && state.dungeonBossFloor && state.dungeonBossPos) {
      // Frame player + boss together (35% toward the boss).
      camera.lookAt(
        state.player.x * 0.65 + state.dungeonBossPos.x * 0.35,
        1.9,
        state.player.z * 0.65 + state.dungeonBossPos.z * 0.35
      );
      return;
    }
    // Look slightly ahead of player so distant town & skyline open up beautifully!
    camera.lookAt(
      state.player.x - Math.sin(state.cam.yaw) * 3.0,
      1.6,
      state.player.z - Math.cos(state.cam.yaw) * 3.0
    );
  }

  // Cycle 250: coalesce resize storms into one buffer realloc
  // per frame; invalid/unchanged sizes are skipped.
  window.addEventListener('resize', scheduleViewportResize);

  window.KotobaGame = {
    startGame,
    _fairShuffle: fairShuffle,
    _viewportResizeDecision: viewportResizeDecision,
    _viewportResizeStats: viewportResizeStats,
    _wheelZoomDelta: wheelZoomDelta,
    _wheelZoomStats: wheelZoomStats,
    _inputClaimDecision: inputClaimDecision,
    _modifierShortcutDecision: modifierShortcutDecision,
    _worldKeyLayerDecision: worldKeyLayerDecision,
    _numpadCodeDecision: numpadCodeDecision,
    _pasteImportDecision: pasteImportDecision,
    _titleOrbitStep: titleOrbitStep,
    _titleOrbitAngle: () => titleOrbitAngle,
    _padIdentityKey: padIdentityKey,
    _padBaselineDecision: padBaselineDecision,
    _mouseReleaseEndsDrag: mouseReleaseEndsDrag,
    _actualHealAmounts: actualHealAmounts,
    _choiceClickAllowed: choiceClickAllowed,
    _confirmTapAllowed: confirmTapAllowed, // cycle 686
    _hudConsumableRepeatAllowed: hudConsumableRepeatAllowed, // cycle 724
    _chipPickRepeatDecision: chipPickRepeatDecision, // cycle 726
    registerVisibleDwellTimer,
    _jumpBufferDecision: jumpBufferDecision,
    _elevatorChoicePlan: elevatorChoicePlan,
    _dungeonTransitionVfxPlan: dungeonTransitionVfxPlan,
    _achievementVfxPlan: achievementVfxPlan,
    _stampVfxPlan: stampVfxPlan,
    _dailyWordsVfxPlan: dailyWordsVfxPlan,
    _mobDexVfxPlan: mobDexVfxPlan,
    _routeUnlockVfxPlan: routeUnlockVfxPlan,
    _elevatorUnlockVfxPlan: elevatorUnlockVfxPlan,
    _regularVfxPlan: regularVfxPlan,
    _purificationVfxPlan: purificationVfxPlan,
    _affinityVfxPlan: affinityVfxPlan,
    _rewardClaimVfxPlan: rewardClaimVfxPlan,
    _socialVfxPlan: socialVfxPlan,
    _ngPlusVfxPlan: ngPlusVfxPlan,
    _streakVfxPlan: streakVfxPlan,
    _menuCompleteVfxPlan: menuCompleteVfxPlan,
    _questCompleteVfxPlan: questCompleteVfxPlan,
    _questAcceptVfxPlan: questAcceptVfxPlan,
    _metaPurchaseVfxPlan: metaPurchaseVfxPlan,
    _dungeonRewardVfxPlan: dungeonRewardVfxPlan,
    _roomClearVfxPlan: roomClearVfxPlan,
    openDungeonElevatorModal,
    // Cycle 141: public time/weather reads for the phone-home guide
    // (previously only on the __KOTOBA_3D__ debug object).
    getTimeMode: () => currentTimeMode,
    getTimeChoice: () => timeChoice,
    getWeather: () => currentWeather,
    getSeason: () => ({ ...seasonState }),
    returnToWorld,
    enterShop,
    enterVillageShop,
    enterVillageShopWhenReady,
    exitShop,
    enterPurgeMode,
    enterBossMode,
    openPhone,
    closePhone,
    closeDialogue,
    travelToInteractable: (id) => {
      const spots = useOsmWorld ? specialWorldSpots : Data.interactables;
      const it = spots.find((x) => x.id === id);
      if (!it) return;
      returnToWorld();
      const safe = resolveWorldCollision(it.x - 2.5, it.z + 2.5);
      state.player.x = safe.x;
      state.player.z = safe.z;
      openDialogue(it);
    },
    teleportToShopDoor: (shop) => {
      if (!shop) return;
      if (state.mode !== 'world') returnToWorld();
      const outX = shop.doorX + Math.sin(shop.yaw) * 2.2;
      const outZ = shop.doorZ + Math.cos(shop.yaw) * 2.2;
      const safe = resolveWorldCollision(outX, outZ);
      state.player.x = safe.x;
      state.player.z = safe.z;
      state.player.yaw = shop.yaw + Math.PI;
      state.cam.yaw = shop.yaw;
      petPos.x = safe.x + 1.2;
      petPos.z = safe.z + 0.6;
      if (window.ShibuyaNpcs) window.ShibuyaNpcs.setWaypoint(null);
      showToast(`${shop.nameKo} 문 앞 도착!`);
    },
    teleportToNpc: (npc, startTalk) => {
      if (!npc) return;
      if (npc.shopId && Study && Study.db && Study.db.shops) {
        const shop = Study.db.shops.find((s) => s.id === npc.shopId);
        if (shop) {
          if (window.ShibuyaNpcs) window.ShibuyaNpcs.setWaypoint(null);
          enterShop(shop, startTalk ? npc : null);
          return;
        }
      }
      if (state.mode !== 'world') returnToWorld();
      const safe = resolveWorldCollision(npc.x, npc.z + 3.2);
      state.player.x = safe.x;
      state.player.z = safe.z;
      state.player.yaw = Math.atan2(npc.x - safe.x, npc.z - safe.z);
      state.cam.yaw = state.player.yaw + Math.PI;
      if (window.ShibuyaNpcs) window.ShibuyaNpcs.setWaypoint(null);
      if (startTalk) interactWithNpc(npc);
      else showToast(`${npc.zone} — ${npc.name} 앞으로 이동!`);
    },
    // Cycle 562: guidance never moves the player. GPS pins live in
    // Shibuya coordinates, so from a village/dungeon/interior the
    // old code called returnToWorld() and teleported the player
    // out (even from a deep dungeon floor) just for tapping
    // "guide me". Now it only names the destination; the pin can
    // be set once the player is back on Shibuya streets.
    gpsGuidanceBlocked: (name) => {
      if (state.mode === 'world') return false;
      showToast(`시부야 거리로 돌아가면 GPS 안내를 시작할 수 있어요: ${name}`, 4600);
      return true;
    },
    setGpsTarget: (npc) => {
      if (!npc || !window.ShibuyaNpcs) return;
      if (window.KotobaGame.gpsGuidanceBlocked(npc.name)) return;
      if (npc.shopId && Study && Study.db && Study.db.shops) {
        const shop = Study.db.shops.find((s) => s.id === npc.shopId);
        if (shop) {
          window.ShibuyaNpcs.setWaypoint({
            id: npc.id, x: shop.doorX, z: shop.doorZ,
            name: `${shop.nameKo} 입구`, zone: npc.name, icon: shop.icon
          });
          showToast(`GPS 설정: ${shop.nameKo} 입구 (${npc.name})`);
          return;
        }
      }
      window.ShibuyaNpcs.setWaypoint(npc);
      showToast(`GPS 설정: ${npc.zone} (${npc.name})`);
    },
    setGpsShop: (shop) => {
      if (!shop || !window.ShibuyaNpcs) return;
      if (window.KotobaGame.gpsGuidanceBlocked(`${shop.nameKo} 입구`)) return;
      window.ShibuyaNpcs.setWaypoint({
        id: shop.id, x: shop.doorX, z: shop.doorZ,
        name: `${shop.nameKo} 입구`, zone: shop.zone, icon: shop.icon
      });
      showToast(`GPS 설정: ${shop.nameKo} 입구`);
    },
    setGpsGate: (zone) => {
      if (!window.ShibuyaNpcs) return;
      if (window.KotobaGame.gpsGuidanceBlocked(zone === 'dungeon' ? '요요기 숲길 → 지하 미궁' : '요요기 숲길 출구')) return;
      const g = specialWorldSpots.find((sp) => sp.id === 'gate_outskirts');
      if (!g) return;
      window.ShibuyaNpcs.setWaypoint({
        id: 'gate_outskirts', x: g.x, z: g.z,
        name: zone === 'dungeon' ? '요요기 숲길 → 지하 미궁' : '요요기 숲길 출구', zone: '퀘스트'
      });
      showToast('GPS 설정: 북쪽 출구(原宿・代々木公園)를 따라가세요. 숲에 들어가면 목표 채집 포인트가 빛납니다!');
    },
    // Cycle 116: map stamp-rally rows route through here. City spots
    // get a direct waypoint; outskirts spots live in another local
    // coordinate space, so guidance goes to the Yoyogi gate instead
    // of planting a city pin at forest coordinates.
    setGpsStamp: (spotOrId) => {
      const spots = (window.KotobaRpgData && window.KotobaRpgData.STAMP_SPOTS) || [];
      const spot = spots.find((s) => s.id === (spotOrId && spotOrId.id ? spotOrId.id : spotOrId));
      if (!spot || !window.ShibuyaNpcs) return false;
      const rally = window.KotobaRpg && window.KotobaRpg.getStampRally
        ? window.KotobaRpg.getStampRally(state.player) : null;
      const row = rally ? rally.spots.find((s) => s.id === spot.id) : null;
      const statusText = row && row.status === 'revisit'
        ? '오늘 재방문 사진 +¥30'
        : row && row.status === 'today'
          ? '오늘 방문 완료 · 내일 재방문 보상'
          : '미수집 · 첫 방문 단어 등록';
      if (spot.zone === 'outskirts') {
        if (window.KotobaGame.gpsGuidanceBlocked(`${spot.nameJa} 명소 도장`)) return false;
        const g = specialWorldSpots.find((sp) => sp.id === 'gate_outskirts');
        if (!g) return false;
        window.ShibuyaNpcs.setWaypoint({
          id: 'gate_outskirts', x: g.x, z: g.z,
          name: `요요기 숲길 → ${spot.nameJa}`, zone: '명소 도장'
        });
        showToast(`GPS 설정: 요요기 숲길 출구 → ${spot.nameJa} (${spot.nameKo}) · ${statusText}`, 4600);
        return true;
      }
      if (window.KotobaGame.gpsGuidanceBlocked(`${spot.nameJa} 명소 도장`)) return false;
      window.ShibuyaNpcs.setWaypoint({
        id: 'stamp_' + spot.id, x: spot.x, z: spot.z,
        name: `${spot.nameJa} 명소 도장`, zone: '명소 도장'
      });
      const d = Math.round(Math.hypot(spot.x - state.player.x, spot.z - state.player.z));
      showToast(`GPS 설정: ${spot.nameJa} (${spot.nameKo}, ${d}m) · ${statusText}`, 4600);
      return true;
    },
    startCombatArena,
    interactWithNpc,
    triggerInteract,
    showBootStatus,
    hideBootStatus,
    enterZone,
    getZoneDef,
    getZones: () => Zones,
    enterOutskirts,
    enterDungeon,
    returnFromDungeon,
    travelToAsakusa,
    triggerAsakusaStation,
    travelToKyoto,
    triggerOsakaStation,
    travelToOsaka,
    triggerOkinawaAirport,
    travelToOkinawa,
    triggerSapporoAirport,
    travelToSapporo,
    triggerKyotoStation,
    healPlayer,
    showToast,
    handleStudyReward,
    updateHudBars,
    spawnWorldEnemies,
    capturePhotoCard,
    openCurrentPhotoCard,
    getQuality,
    // Cycle 185: multiplayer presence renders remote avatars into
    // the shared scene (js/multiplayer.js).
    getScene: () => scene,
    getState: () => state
  };

  window.__KOTOBA_3D__ = {
    getState: () => ({
      mode: state.mode,
      activeShop: state.activeShop ? state.activeShop.id : null,
      frames: state.frames,
      fps: state.fps,
      player: { x: +state.player.x.toFixed(2), z: +state.player.z.toFixed(2) },
      enemies: state.enemies.length,
      arena: { ...state.arena, remaining: arenaRemaining() },
      purgeScore: state.purge.score,
      purgeDestroyed: state.purge.destroyed,
      purgeTotal: state.purge.totalVoxels,
      bossHp: state.boss.hp,
      bossStagger: state.boss.stagger,
      parryActive: state.boss.parryActive,
      combo: state.combo,
      uiPaused: uiPauseActive,
      heldKeys: Object.keys(state.keys).filter((c) => state.keys[c]),
      joy: { active: state.joy.active, x: +state.joy.x.toFixed(2), y: +state.joy.y.toFixed(2) },
      camDragActive: state.camDrag.active,
      pinchActive: pinch.active,
      kbInset: kbInsetPx,
      wakeLock: !!wakeLockSentinel,
      pad: { connected: state.pad.connected, x: +state.pad.x.toFixed(2), y: +state.pad.y.toFixed(2) },
      quality: getQuality()
    }),
    _qualityNextIndex: qualityNextIndex,
    _toastPriority: toastPriority,
    _createToastQueue: createToastQueue,
    _toastRemainingMs: toastRemainingMs,
    _shouldSuppressWordCard: shouldSuppressWordCard,
    _createVisibleDwellTimer: createVisibleDwellTimer,
    _levelUpBannerDwell: () => levelUpBannerDwell.snapshot(),
    _wordCardDwell: () => wordCardDwell.snapshot(),
    _showLevelUpBanner: showLevelUpBanner,
    _toastSnapshot: () => toastQueue.snapshot(),
    _showToast: showToast,
    _isUiPauseOpen: isUiPauseOpen,
    _pauseReasonStep: pauseReasonStep,
    _uiPauseDecision: uiPauseDecision,
    _coveredRenderDecision: coveredRenderDecision,
    _coverMeasureDecision: coverMeasureDecision,
    _frameQualitySampleDecision: frameQualitySampleDecision,
    _ambientRenderDecision: ambientRenderDecision,
    _dampFactor: dampFactor,
    _decayFactor: decayFactor,
    _rateDampFactor: rateDampFactor,
    _coverMeasureCount: () => coverMeasureCount,
    _qualitySampleCount: () => qualitySampleCount,
    _renderCount: () => renderCount,
    _pauseReasons: () => pauseReasons.slice(),
    _seatedHealStep: seatedHealStep,
    _slashDamage: slashDamage,
    _photoCoverCrop: photoCoverCrop,
    _photoCardText: photoCardText,
    _photoFileName: photoFileName,
    _normalizePhotoMeta: normalizePhotoMeta,
    _photoCardApplyDecision: photoCardApplyDecision,
    _lazyActionDecision: lazyActionDecision,
    _arenaRewardFor: arenaRewardFor,
    _arenaProgressOf: arenaProgressOf,
    _arenaStartDecision: arenaStartDecision,
    _enemyScale: enemyScale,
    startGame, enterZone, getZoneDef, enterPurgeMode, firePurgeBolt, enterBossMode,
    enterShop, exitShop, enterOutskirts, enterDungeon, healPlayer,
    getRenderStats: () => (renderer && renderer.info && renderer.info.render
      ? { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory && renderer.info.memory.geometries, textures: renderer.info.memory && renderer.info.memory.textures }
      : null),
    teleportToShopDoor: (shopId) => {
      const shop = (Study && Study.db && Study.db.shops || []).find((s) => s.id === shopId);
      if (shop) window.KotobaGame.teleportToShopDoor(shop);
    },
    enterShopById: (shopId) => {
      const shop = (Study && Study.db && Study.db.shops || []).find((s) => s.id === shopId);
      if (shop) enterShop(shop);
    },
    triggerBossParry, resolveParry, startOugiChant,
    openDialogue: (idx) => openDialogue(Data.interactables[idx || 1]),
    openPhone, returnToWorld, performSlash, performJump, performDash,
    triggerPetCommandAttack, triggerPetFeed, triggerPetStudyTalk, togglePetQuickMenu,
    setTimeOfDay,
    getTimeMode: () => currentTimeMode,
    getTimeChoice: () => timeChoice,
    getWeather: () => currentWeather,
    getSeason: () => ({ ...seasonState }),
    setQaCamera: (pos, lookAt, fov) => {
      qaCameraOverride = pos && lookAt ? { pos, lookAt, fov: fov || 50 } : null;
    },
    setJoy: (x, y) => { state.joy.x = x; state.joy.y = y; updateJoyVisual(x, y); },
    orbit: (dx, dy) => applyCameraDelta(dx, dy),
    _cameraPitchDelta: cameraPitchDelta,
    _appVersionLabel: appVersionLabel,
    _backupReminderDecision: backupReminderDecision,
    _storagePersistenceDecision: storagePersistenceDecision,
    _camPitch: () => state.cam.pitch,
    getPetInfo: () => ({
      breed: shibaPet.getBreed ? shibaPet.getBreed() : 'shiba',
      accessory: shibaPet.getAccessory ? shibaPet.getAccessory() : null,
      pos: { x: +shibaPet.root.position.x.toFixed(2), z: +shibaPet.root.position.z.toFixed(2) }
    }),
    setPetAppearance: (breed, itemId) => shibaPet.setAppearance && shibaPet.setAppearance(breed, itemId)
  };

  let hudAvatarCache = '';
  window.addEventListener('kotoba:profile-updated', () => {
    syncPetAppearance(true);
    // Cycle 43: only rewrite the avatar DOM when it actually
    // changed (character/costume), not on every profile save.
    if (Study && hudAvatarSlot) {
      const avatarHtml = Study.renderShibaAvatarHtml(36, 'hud-shiba');
      if (avatarHtml !== hudAvatarCache) { hudAvatarCache = avatarHtml; hudAvatarSlot.innerHTML = avatarHtml; }
    }
  });
  window.addEventListener('kotoba:rpg-updated', () => {
    // Cycle 15: stamp markers may not exist yet if the world built
    // before rpg-data arrived; creation is idempotent.
    createStampMarkers();
    updateNpcProgressHud();
    updateHudBars();
  });
  window.addEventListener('kotoba:lazy-loaded', (e) => {
    const name = e && e.detail && e.detail.name;
    if (name === 'pet') ensurePetInit();
    if (name === 'rpg') { createStampMarkers(); updateNpcProgressHud(); updateHudBars(); }
  });

  renderTitleSeasonBadge();
  updateTitleNpcChip();
  window.addEventListener('kotoba:study-ready', updateTitleNpcChip);
  renderKotobaDock();
  updateHudBars();
  requestAnimationFrame(tick);
})();
