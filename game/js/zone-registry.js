// Phase 0: Declarative zone registry & pure transition planner.
// Single source of truth for all state.mode / 3D zone metadata:
// group binding, lazy loader, camera, lighting/fog, HUD/minimap labels,
// spawn defaults, BGM mood, multiplayer zone string, and §7.5 theme/budget.
//
// Multiplayer zone naming rule (matches multiplayer.js MP_ZONE_RE):
//   /^[a-z]+(:[A-Za-z0-9_-]+)?$/
// Existing Shibuya zones keep their exact legacy strings:
//   world -> 'city', outskirts -> 'outskirts', dungeon -> 'dungeon:<floor>',
//   interior -> 'shop:<shopId>', boss -> 'city', purge -> 'purge'
// Future towns / adjacent districts follow:
//   'city:harajuku', 'city:asakusa', 'city:kyoto', 'city:osaka',
//   'city:okinawa', 'city:gangnam', 'field:<id>', 'dungeon:<id>'
//
// Adding a future zone (e.g. Phase 1 Harajuku) requires a single call:
//   window.KotobaZones.register({
//     id: 'harajuku',
//     kind: 'city',
//     townId: 'harajuku',
//     mpZone: 'city:harajuku',
//     group: { key: 'harajuku', create: 'lazy', clear: { global: 'ShibuyaHarajuku', method: 'clear' } },
//     loader: { module: 'harajuku', global: 'ShibuyaHarajuku', src: 'js/harajuku-system.js', requiresRpg: true, rpgRequired: false },
//     camera: { mode: 'orbit', yaw: 0, pitch: 0.62, dist: 18.5, distRange: [10, 30], snap: true },
//     lighting: { mode: 'timeOfDay', skyVisible: true, rainAudio: true, timeCycle: true },
//     hud: { questLabel: '...', photoLabel: '...', minimapLabel: 'HARAJUKU', showMinimap: true, showExitBtn: true, exitIcon: 'city', exitTitle: '시부야 마을로 복귀' },
//     spawn: { x: 0, z: 30, yaw: Math.PI },
//     bgm: 'explore',
//     theme: { palette: { primary: '#e8a7b8', accent: '#8fc79b' }, pedVoicePoolId: 'harajuku_youth', outfitSetId: 'harajuku_fashion' }
//   });
(function () {
  'use strict';

  var MP_ZONE_RE = /^[a-z]+(:[A-Za-z0-9_-]+)?$/;
  var ZONE_ID_RE = /^[a-z][a-z0-9_-]{0,39}$/;

  // §7.4 baseline asset budget guardrails per zone (maxDrawCalls is null
  // until calibrated against a live Shibuya WebGL capture).
  var DEFAULT_ASSET_BUDGET = Object.freeze({
    maxGlbBytes: 2 * 1024 * 1024,
    maxLandmarkGlbBytes: 500 * 1024,
    maxTexturePx: 512,
    maxDrawCalls: null,
    maxParticles: 160
  });

  function cloneAssetBudget(overrides) {
    var src = overrides && typeof overrides === 'object' ? overrides : {};
    return {
      maxGlbBytes: Number.isFinite(src.maxGlbBytes) ? src.maxGlbBytes : DEFAULT_ASSET_BUDGET.maxGlbBytes,
      maxLandmarkGlbBytes: Number.isFinite(src.maxLandmarkGlbBytes) ? src.maxLandmarkGlbBytes : DEFAULT_ASSET_BUDGET.maxLandmarkGlbBytes,
      maxTexturePx: Number.isFinite(src.maxTexturePx) ? src.maxTexturePx : DEFAULT_ASSET_BUDGET.maxTexturePx,
      maxDrawCalls: src.maxDrawCalls === null || Number.isFinite(src.maxDrawCalls) ? src.maxDrawCalls : DEFAULT_ASSET_BUDGET.maxDrawCalls,
      maxParticles: Number.isFinite(src.maxParticles) ? src.maxParticles : DEFAULT_ASSET_BUDGET.maxParticles
    };
  }

  // Built-in zone & mode definitions covering every state.mode in game.js.
  var BUILTIN_LIST = [
    {
      id: 'world',
      kind: 'city',
      playable: true,
      sessionPersist: true,
      sessionBound: 175,
      unlockByDefault: true,
      townId: 'shibuya',
      group: { key: 'world', create: 'static', clear: null },
      loader: null,
      camera: {
        mode: 'orbit',
        yaw: 0.22,
        pitch: 0.64,
        dist: 'controls', // uses controlsSettings.camDist
        distRange: [14, 38],
        snap: false
      },
      lighting: {
        mode: 'timeOfDay',
        skyVisible: true,
        fog: { near: 82, far: 255, color: 0xcfe7ec },
        lights: null,
        forceNightTheme: false,
        rainAudio: true,
        timeCycle: true
      },
      hud: {
        questLabel: '시부야 간판 · 라멘집 · 1P 파괴',
        photoLabel: '시부야 거리',
        minimapLabel: null, // dynamic: updateNpcProgressHud() writes MAP · N NPC
        showHud: true,
        showMinimap: true,
        showJoystick: true,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: false,
        exitIcon: 'door',
        exitTitle: '시부야 거리로 나가기',
        attackJp: '斬',
        attackSub: 'SLASH',
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: false,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: true,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: {
        x: 0,
        z: 6,
        fallbackX: 0,
        fallbackZ: 12,
        yaw: null,
        resolveCollision: true,
        petOffset: { x: 1.25, z: 0.6 }
      },
      bgm: 'explore',
      mpZone: 'city',
      mpZoneParam: null,
      theme: {
        palette: {
          primary: '#5b9db8',
          accent: '#e8a7b8',
          skyDay: '#cfe7ec',
          skySunset: '#f2c9a7',
          skyNight: '#20343a',
          fog: '#cfe7ec'
        },
        pedVoicePoolId: 'shibuya_standard',
        outfitSetId: 'shibuya_urban',
        assetBudget: cloneAssetBudget({ maxParticles: 160 })
      }
    },
    {
      id: 'outskirts',
      kind: 'field',
      playable: true,
      sessionPersist: true,
      sessionBound: 175,
      unlockByDefault: true,
      townId: 'shibuya',
      group: {
        key: 'outskirts',
        create: 'static',
        clear: { global: 'ShibuyaOutskirts', method: 'clear' }
      },
      loader: {
        module: 'outskirts',
        global: 'ShibuyaOutskirts',
        src: 'js/outskirts-system.js',
        requiresRpg: true,
        rpgRequired: true
      },
      camera: {
        mode: 'orbit',
        yaw: 0,
        pitch: 0.62,
        dist: 18.5,
        distRange: [10, 30],
        snap: true
      },
      lighting: {
        mode: 'timeOfDay',
        skyVisible: true,
        fog: { near: 82, far: 255, color: 0xcfe7ec },
        lights: null,
        forceNightTheme: false,
        rainAudio: true,
        timeCycle: true
      },
      hud: {
        questLabel: '요요기 공원 숲길 · 채집 & 초급 몹 전투 · 북쪽 신사 20층 미궁',
        photoLabel: '요요기 숲길',
        minimapLabel: 'YOYOGI PARK',
        showHud: true,
        showMinimap: true,
        showJoystick: true,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: true,
        exitIcon: 'city',
        exitTitle: '시부야 마을로 복귀',
        attackJp: '斬',
        attackSub: 'SLASH',
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: true,
        hideChatBubbles: true,
        hideWorldMarkers: true,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: true,
        useDoorFade: true,
        defaultToast: '요요기 공원 숲길에 도착했습니다! 약초·버섯을 채집하고 북쪽 던전으로 향하세요.'
      },
      spawn: {
        x: 0,
        z: 48,
        yaw: Math.PI,
        fromDungeon: { x: 0, z: -45, yaw: 0 },
        resolveCollision: false,
        petOffset: { x: 1.3, z: 0.8 }
      },
      bgm: 'dungeon',
      mpZone: 'outskirts',
      mpZoneParam: null,
      theme: {
        palette: {
          primary: '#6f9e7a',
          accent: '#8fc79b',
          skyDay: '#cfe7ec',
          skySunset: '#f2c9a7',
          skyNight: '#20343a',
          fog: '#cfe7ec'
        },
        pedVoicePoolId: 'yoyogi_park',
        outfitSetId: 'yoyogi_casual',
        assetBudget: cloneAssetBudget({ maxParticles: 120 })
      }
    },
    {
      id: 'dungeon',
      kind: 'dungeon',
      playable: true,
      sessionPersist: true,
      sessionBound: 40,
      unlockByDefault: true,
      townId: 'shibuya',
      group: {
        key: 'dungeon',
        create: 'static',
        clear: { global: 'ShibuyaDungeon', method: 'clear' }
      },
      loader: {
        module: 'dungeon',
        global: 'ShibuyaDungeon',
        src: 'js/dungeon-system.js',
        requiresRpg: true,
        rpgRequired: true
      },
      camera: {
        // Cycle 403 (user feedback): rooms doubled to 12-20m on 62m
        // floors, so pull back further for a wider, less blocked view.
        mode: 'orbit',
        yaw: 0,
        pitch: 0.78,
        bossPitch: 0.7,
        dist: 32,
        bossDist: 36,
        distRange: [22, 56],
        snap: true
      },
      lighting: {
        mode: 'override',
        skyVisible: false,
        fog: { near: 24, far: 78, color: null },
        lights: {
          hemiIntensity: 0.5,
          dirIntensity: 0.42,
          rimIntensity: 0.32,
          signWarm: { color: null, intensity: 26, distance: 30 },
          signRose: { color: 0xffb36b, intensity: 18, distance: 30 }
        },
        forceNightTheme: true,
        rainAudio: false,
        timeCycle: false
      },
      hud: {
        questLabel: '지하 미궁',
        photoLabel: '지하 미궁',
        minimapLabel: 'DUNGEON',
        showHud: true,
        showMinimap: true, // cycle 365: explored-room fog-of-war minimap
        showJoystick: true,
        showBossHud: false, // dynamic: toggled per floor isBossFloor
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: true,
        exitIcon: 'door',
        exitTitle: '지상 던전 입구로 귀환',
        attackJp: '斬',
        attackSub: 'SLASH',
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: true,
        hideChatBubbles: true,
        hideWorldMarkers: true,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: true,
        useDoorFade: true,
        defaultToast: null
      },
      spawn: {
        x: 0,
        z: 9.2,
        yaw: Math.PI,
        viaElevator: { x: -8, z: 8.6 },
        resolveCollision: false,
        petOffset: { x: 1.25, z: 0.6 }
      },
      bgm: 'dungeon',
      mpZone: 'dungeon',
      mpZoneParam: 'dungeonFloor',
      theme: {
        palette: {
          primary: '#3b4a54',
          accent: '#ffb36b',
          skyDay: '#141a24',
          skySunset: '#141a24',
          skyNight: '#141a24',
          fog: '#141a24'
        },
        pedVoicePoolId: null,
        outfitSetId: null,
        assetBudget: cloneAssetBudget({ maxParticles: 100 })
      }
    },
    {
      id: 'interior',
      kind: 'interior',
      playable: true,
      sessionPersist: true,
      sessionBound: 40,
      unlockByDefault: true,
      townId: 'shibuya',
      group: {
        key: 'interior',
        create: 'static',
        clear: { global: 'ShibuyaInteriors', method: 'clearInterior' }
      },
      loader: {
        module: 'interior',
        global: 'ShibuyaInteriors',
        src: 'js/interior-system.js',
        requiresRpg: true,
        rpgRequired: false
      },
      camera: {
        mode: 'interior',
        yaw: 0,
        pitch: 0.56,
        dist: 14.5,
        distRange: [7.5, 22],
        snap: true
      },
      lighting: {
        mode: 'inherit',
        skyVisible: null,
        fog: null,
        lights: null,
        forceNightTheme: false,
        rainAudio: false,
        timeCycle: true
      },
      hud: {
        questLabel: null, // dynamic per shop name
        photoLabel: '시부야 상점',
        minimapLabel: null,
        showHud: true,
        showMinimap: false,
        showJoystick: true,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: true,
        exitIcon: 'door',
        exitTitle: '시부야 거리로 나가기',
        attackJp: null,
        attackSub: null,
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: true,
        hideChatBubbles: true,
        hideWorldMarkers: true,
        hideContextBtn: true,
        hideGpsBanner: true,
        closeModals: false,
        useDoorFade: true,
        defaultToast: null
      },
      spawn: {
        x: 0,
        z: 5.0,
        yaw: Math.PI,
        resolveCollision: false,
        petOffset: { x: 1.25, z: 0.45 }
      },
      bgm: 'explore',
      mpZone: 'shop',
      mpZoneParam: 'shopId',
      theme: {
        palette: {
          primary: '#d8c9a8',
          accent: '#ffc98a',
          skyDay: '#fff7e8',
          skySunset: '#f2c9a7',
          skyNight: '#20343a',
          fog: '#fff7e8'
        },
        pedVoicePoolId: 'shibuya_shop',
        outfitSetId: 'shibuya_shop_staff',
        assetBudget: cloneAssetBudget({ maxParticles: 60 })
      }
    },
    {
      id: 'boss',
      kind: 'arena',
      playable: true,
      sessionPersist: false,
      sessionBound: 40,
      unlockByDefault: true,
      townId: 'shibuya',
      group: { key: 'boss', create: 'static', clear: null },
      loader: null,
      camera: {
        mode: 'orbit',
        yaw: 0,
        pitch: 0.14,
        dist: null, // preserves current cam.dist
        distRange: [14, 38],
        snap: false
      },
      lighting: {
        mode: 'inherit',
        skyVisible: null,
        fog: null,
        lights: null,
        forceNightTheme: false,
        rainAudio: true,
        timeCycle: false
      },
      hud: {
        questLabel: '탄막 회피 후 회화 패링(言霊波)으로 그로기 유발!',
        photoLabel: '미궁 20층 METRO OVERLORD 결전',
        minimapLabel: null,
        showHud: true,
        showMinimap: false,
        showJoystick: true,
        showBossHud: true,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: true,
        exitIcon: null,
        exitTitle: null,
        attackJp: '斬',
        attackSub: 'SLASH',
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: true,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: true,
        hideGpsBanner: false,
        closeModals: false,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: {
        x: -1.2,
        z: 7.2,
        yaw: Math.PI,
        resolveCollision: false,
        petOffset: null
      },
      bgm: 'boss',
      mpZone: 'dungeon:shibuya',
      mpZoneParam: null,
      theme: {
        palette: {
          primary: '#1a1536',
          accent: '#d96c75',
          skyDay: '#1a1536',
          skySunset: '#1a1536',
          skyNight: '#1a1536',
          fog: '#1a1536'
        },
        pedVoicePoolId: null,
        outfitSetId: null,
        assetBudget: cloneAssetBudget({ maxParticles: 120 })
      }
    },
    {
      id: 'purge',
      kind: 'arena',
      playable: true,
      sessionPersist: false,
      sessionBound: 40,
      unlockByDefault: true,
      townId: 'shibuya',
      group: { key: 'purge', create: 'static', clear: null },
      loader: null,
      camera: {
        mode: 'firstPerson',
        yaw: 0,
        pitch: 0,
        dist: null,
        distRange: null,
        snap: false
      },
      lighting: {
        mode: 'inherit',
        skyVisible: null,
        fog: null,
        lights: null,
        forceNightTheme: false,
        rainAudio: false,
        timeCycle: false
      },
      hud: {
        questLabel: '드래그 조준 · 撃 버튼으로 3D [閉] 봉인 파괴!',
        photoLabel: '시부야역 봉인 정화',
        minimapLabel: null,
        showHud: true,
        showMinimap: false,
        showJoystick: false,
        showBossHud: false,
        showPurgeHud: true,
        showPurgeCrosshair: true,
        showExitBtn: true,
        exitIcon: null,
        exitTitle: null,
        attackJp: '撃',
        attackSub: 'FIRE',
        showHero: false,
        showPet: false,
        showGauntlet: true,
        hideNpcLabels: true,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: true,
        hideGpsBanner: false,
        closeModals: false,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: {
        x: 0,
        z: 0,
        yaw: 0,
        resolveCollision: false,
        petOffset: null
      },
      bgm: 'boss',
      mpZone: 'purge',
      mpZoneParam: null,
      theme: {
        palette: {
          primary: '#251d4a',
          accent: '#8fb4c2',
          skyDay: '#251d4a',
          skySunset: '#251d4a',
          skyNight: '#251d4a',
          fog: '#251d4a'
        },
        pedVoicePoolId: null,
        outfitSetId: null,
        assetBudget: cloneAssetBudget({ maxParticles: 120 })
      }
    },
    {
      id: 'title',
      kind: 'title',
      playable: false,
      sessionPersist: false,
      sessionBound: 175,
      unlockByDefault: false,
      townId: 'shibuya',
      group: { key: 'world', create: 'static', clear: null },
      loader: null,
      camera: { mode: 'inherit', yaw: null, pitch: null, dist: null, distRange: [14, 38], snap: false },
      lighting: { mode: 'timeOfDay', skyVisible: true, fog: null, lights: null, forceNightTheme: false, rainAudio: false, timeCycle: false },
      hud: {
        questLabel: null,
        photoLabel: '시부야 거리',
        minimapLabel: null,
        showHud: false,
        showMinimap: false,
        showJoystick: false,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: false,
        exitIcon: null,
        exitTitle: null,
        attackJp: null,
        attackSub: null,
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: false,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: false,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: { x: 0, z: 6, yaw: null, resolveCollision: false, petOffset: null },
      bgm: 'explore',
      mpZone: 'city',
      mpZoneParam: null,
      theme: {
        palette: {
          primary: '#5b9db8',
          accent: '#e8a7b8',
          skyDay: '#cfe7ec',
          skySunset: '#f2c9a7',
          skyNight: '#20343a',
          fog: '#cfe7ec'
        },
        pedVoicePoolId: 'shibuya_standard',
        outfitSetId: 'shibuya_urban',
        assetBudget: cloneAssetBudget()
      }
    },
    {
      id: 'dialogue',
      kind: 'overlay',
      playable: false,
      sessionPersist: false,
      sessionBound: 175,
      unlockByDefault: false,
      townId: null,
      group: { key: null, create: 'none', clear: null },
      loader: null,
      camera: { mode: 'inherit', yaw: null, pitch: null, dist: null, distRange: [14, 38], snap: false },
      lighting: { mode: 'inherit', skyVisible: null, fog: null, lights: null, forceNightTheme: false, rainAudio: false, timeCycle: false },
      hud: {
        questLabel: null,
        photoLabel: '시부야 회화',
        minimapLabel: null,
        showHud: false,
        showMinimap: false,
        showJoystick: false,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: false,
        exitIcon: null,
        exitTitle: null,
        attackJp: null,
        attackSub: null,
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: false,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: false,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: { x: 0, z: 0, yaw: null, resolveCollision: false, petOffset: null },
      bgm: 'explore',
      mpZone: 'city',
      mpZoneParam: null,
      theme: {
        palette: { primary: '#5b9db8', accent: '#e8a7b8', skyDay: '#cfe7ec', skySunset: '#f2c9a7', skyNight: '#20343a', fog: '#cfe7ec' },
        pedVoicePoolId: null,
        outfitSetId: null,
        assetBudget: cloneAssetBudget()
      }
    },
    {
      id: 'phone',
      kind: 'overlay',
      playable: false,
      sessionPersist: false,
      sessionBound: 175,
      unlockByDefault: false,
      townId: null,
      group: { key: null, create: 'none', clear: null },
      loader: null,
      camera: { mode: 'inherit', yaw: null, pitch: null, dist: null, distRange: [14, 38], snap: false },
      lighting: { mode: 'inherit', skyVisible: null, fog: null, lights: null, forceNightTheme: false, rainAudio: false, timeCycle: false },
      hud: {
        questLabel: null,
        photoLabel: '시부야 거리',
        minimapLabel: null,
        showHud: false,
        showMinimap: false,
        showJoystick: false,
        showBossHud: false,
        showPurgeHud: false,
        showPurgeCrosshair: false,
        showExitBtn: false,
        exitIcon: null,
        exitTitle: null,
        attackJp: null,
        attackSub: null,
        showHero: true,
        showPet: true,
        showGauntlet: false,
        hideNpcLabels: false,
        hideChatBubbles: false,
        hideWorldMarkers: false,
        hideContextBtn: false,
        hideGpsBanner: false,
        closeModals: false,
        useDoorFade: false,
        defaultToast: null
      },
      spawn: { x: 0, z: 0, yaw: null, resolveCollision: false, petOffset: null },
      bgm: 'explore',
      mpZone: 'city',
      mpZoneParam: null,
      theme: {
        palette: { primary: '#5b9db8', accent: '#e8a7b8', skyDay: '#cfe7ec', skySunset: '#f2c9a7', skyNight: '#20343a', fog: '#cfe7ec' },
        pedVoicePoolId: null,
        outfitSetId: null,
        assetBudget: cloneAssetBudget()
      }
    }
  ];

  var DEFS = Object.create(null);
  var ORDER = [];

  function isValidMpZone(str) {
    return typeof str === 'string' && MP_ZONE_RE.test(str);
  }

  function normalizeZoneDef(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Zone definition must be an object');
    var id = String(raw.id || '').trim();
    if (!ZONE_ID_RE.test(id)) throw new Error('Invalid zone id: ' + id);
    var mpZone = raw.mpZone != null ? String(raw.mpZone) : ('city:' + id);
    if (!isValidMpZone(mpZone)) throw new Error('Invalid mpZone "' + mpZone + '" for zone ' + id);
    var cam = raw.camera || {};
    var lgt = raw.lighting || {};
    var hud = raw.hud || {};
    var sp = raw.spawn || {};
    var grp = raw.group || { key: id, create: 'lazy', clear: null };
    var th = raw.theme || {};
    var pal = th.palette || {};
    var loader = raw.loader && typeof raw.loader === 'object' ? {
      module: String(raw.loader.module || id),
      global: String(raw.loader.global || ''),
      src: raw.loader.src || null,
      srcs: Array.isArray(raw.loader.srcs) ? raw.loader.srcs.slice() : null,
      requiresRpg: !!raw.loader.requiresRpg,
      rpgRequired: !!raw.loader.rpgRequired
    } : null;

    return {
      id: id,
      kind: raw.kind || 'city',
      playable: raw.playable !== false,
      sessionPersist: raw.sessionPersist !== undefined ? !!raw.sessionPersist : (raw.playable !== false),
      sessionBound: Number.isFinite(raw.sessionBound) ? raw.sessionBound : 175,
      unlockByDefault: !!raw.unlockByDefault,
      townId: raw.townId !== undefined ? raw.townId : id,
      group: {
        key: grp.key !== undefined ? grp.key : id,
        create: grp.create || 'lazy',
        clear: grp.clear && grp.clear.global && grp.clear.method
          ? { global: String(grp.clear.global), method: String(grp.clear.method) }
          : null
      },
      loader: loader,
      camera: {
        mode: cam.mode || 'orbit',
        yaw: cam.yaw !== undefined ? cam.yaw : 0,
        pitch: cam.pitch !== undefined ? cam.pitch : 0.62,
        bossPitch: cam.bossPitch !== undefined ? cam.bossPitch : null,
        dist: cam.dist !== undefined ? cam.dist : 18.5,
        bossDist: cam.bossDist !== undefined ? cam.bossDist : null,
        distRange: Array.isArray(cam.distRange) && cam.distRange.length === 2
          ? [cam.distRange[0], cam.distRange[1]] : [10, 30],
        snap: cam.snap !== undefined ? !!cam.snap : true
      },
      lighting: {
        mode: lgt.mode || 'timeOfDay',
        skyVisible: lgt.skyVisible !== undefined ? lgt.skyVisible : true,
        fog: lgt.fog && typeof lgt.fog === 'object' ? {
          near: lgt.fog.near,
          far: lgt.fog.far,
          color: lgt.fog.color !== undefined ? lgt.fog.color : null
        } : null,
        lights: lgt.lights ? JSON.parse(JSON.stringify(lgt.lights)) : null,
        forceNightTheme: !!lgt.forceNightTheme,
        rainAudio: lgt.rainAudio !== undefined ? !!lgt.rainAudio : (lgt.mode === 'timeOfDay'),
        timeCycle: lgt.timeCycle !== undefined ? !!lgt.timeCycle : (lgt.mode === 'timeOfDay')
      },
      hud: {
        questLabel: hud.questLabel !== undefined ? hud.questLabel : null,
        photoLabel: hud.photoLabel !== undefined ? hud.photoLabel : null,
        minimapLabel: hud.minimapLabel !== undefined ? hud.minimapLabel : null,
        showHud: hud.showHud !== undefined ? !!hud.showHud : true,
        showMinimap: hud.showMinimap !== undefined ? !!hud.showMinimap : true,
        showJoystick: hud.showJoystick !== undefined ? !!hud.showJoystick : true,
        showBossHud: !!hud.showBossHud,
        showPurgeHud: !!hud.showPurgeHud,
        showPurgeCrosshair: !!hud.showPurgeCrosshair,
        showExitBtn: !!hud.showExitBtn,
        exitIcon: hud.exitIcon !== undefined ? hud.exitIcon : 'city',
        exitTitle: hud.exitTitle !== undefined ? hud.exitTitle : null,
        attackJp: hud.attackJp !== undefined ? hud.attackJp : '斬',
        attackSub: hud.attackSub !== undefined ? hud.attackSub : 'SLASH',
        showHero: hud.showHero !== undefined ? !!hud.showHero : true,
        showPet: hud.showPet !== undefined ? !!hud.showPet : true,
        showGauntlet: !!hud.showGauntlet,
        hideNpcLabels: hud.hideNpcLabels !== undefined ? !!hud.hideNpcLabels : true,
        hideChatBubbles: hud.hideChatBubbles !== undefined ? !!hud.hideChatBubbles : true,
        hideWorldMarkers: hud.hideWorldMarkers !== undefined ? !!hud.hideWorldMarkers : true,
        hideContextBtn: !!hud.hideContextBtn,
        hideGpsBanner: !!hud.hideGpsBanner,
        closeModals: hud.closeModals !== undefined ? !!hud.closeModals : true,
        useDoorFade: hud.useDoorFade !== undefined ? !!hud.useDoorFade : true,
        defaultToast: hud.defaultToast !== undefined ? hud.defaultToast : null
      },
      exitTo: raw.exitTo && typeof raw.exitTo === 'object' ? {
        zone: String(raw.exitTo.zone || 'world'),
        from: raw.exitTo.from ? String(raw.exitTo.from) : null
      } : null,
      spawn: {
        x: Number.isFinite(sp.x) ? sp.x : 0,
        z: Number.isFinite(sp.z) ? sp.z : 0,
        fallbackX: Number.isFinite(sp.fallbackX) ? sp.fallbackX : null,
        fallbackZ: Number.isFinite(sp.fallbackZ) ? sp.fallbackZ : null,
        yaw: sp.yaw !== undefined ? sp.yaw : Math.PI,
        fromDungeon: sp.fromDungeon ? { x: sp.fromDungeon.x, z: sp.fromDungeon.z, yaw: sp.fromDungeon.yaw } : null,
        viaElevator: sp.viaElevator ? { x: sp.viaElevator.x, z: sp.viaElevator.z } : null,
        resolveCollision: !!sp.resolveCollision,
        petOffset: sp.petOffset === null ? null
          : (sp.petOffset && Number.isFinite(sp.petOffset.x) && Number.isFinite(sp.petOffset.z))
            ? { x: sp.petOffset.x, z: sp.petOffset.z }
            : { x: 1.25, z: 0.6 }
      },
      bgm: raw.bgm !== undefined ? raw.bgm : 'explore',
      mpZone: mpZone,
      mpZoneParam: raw.mpZoneParam || null,
      theme: {
        palette: {
          primary: pal.primary || '#5b9db8',
          accent: pal.accent || '#e8a7b8',
          skyDay: pal.skyDay || '#cfe7ec',
          skySunset: pal.skySunset || '#f2c9a7',
          skyNight: pal.skyNight || '#20343a',
          fog: pal.fog || '#cfe7ec'
        },
        pedVoicePoolId: th.pedVoicePoolId !== undefined ? th.pedVoicePoolId : null,
        outfitSetId: th.outfitSetId !== undefined ? th.outfitSetId : null,
        assetBudget: cloneAssetBudget(th.assetBudget)
      }
    };
  }

  function register(raw) {
    var def = normalizeZoneDef(raw);
    if (!DEFS[def.id]) ORDER.push(def.id);
    DEFS[def.id] = def;
    // If boot-loader is already up and this zone declares a lazy script,
    // auto-register it so lazyGate can load it without editing boot-loader.js.
    if (typeof window !== 'undefined' && window.KotobaLazy
      && window.KotobaLazy.registerModule && def.loader
      && def.loader.module && def.loader.global && (def.loader.src || def.loader.srcs)) {
      window.KotobaLazy.registerModule(def.loader.module, {
        src: def.loader.src,
        srcs: def.loader.srcs,
        global: def.loader.global
      });
    }
    return def;
  }

  for (var i = 0; i < BUILTIN_LIST.length; i++) {
    register(BUILTIN_LIST[i]);
  }

  // Phase 1: Harajuku adjacent district — registered via the single-call
  // KotobaZones.register() contract (no dungeon, walkable from Yoyogi Park).
  register({
    id: 'harajuku',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 70,
    unlockByDefault: false,
    townId: 'harajuku',
    mpZone: 'city:harajuku',
    exitTo: { zone: 'outskirts', from: 'harajuku' },
    group: {
      key: 'harajuku',
      create: 'lazy',
      clear: { global: 'ShibuyaHarajuku', method: 'clear' }
    },
    loader: {
      module: 'harajuku',
      global: 'ShibuyaHarajuku',
      src: 'js/harajuku-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.60,
      dist: 16.5,
      distRange: [10, 28],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 68, far: 210, color: 0xf7e3eb },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '하라주쿠 다케시타도리 · 패션 골목 & 메이지신궁 숲 입구',
      photoLabel: '하라주쿠 거리',
      minimapLabel: 'HARAJUKU',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'door',
      exitTitle: '요요기 숲길로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '하라주쿠에 도착했어요! 다케시타도리 아치와 메이지신궁 숲 입구를 둘러보세요.'
    },
    spawn: {
      x: 0,
      z: 34,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#f4a7c1',
        accent: '#8ee3c8',
        skyDay: '#f7e6ef',
        skySunset: '#f7c5b4',
        skyNight: '#282342',
        fog: '#f5e4ec'
      },
      pedVoicePoolId: 'harajuku_youth',
      outfitSetId: 'harajuku_fashion',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 260,
        maxParticles: 110
      })
    }
  });

  // Phase 2: Asakusa / Skytree adjacent district — locked until Shibuya Station
  // Ginza Line train ticket quest is completed; lazy-loaded via KotobaLazy.
  register({
    id: 'asakusa',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 80,
    unlockByDefault: false,
    townId: 'asakusa',
    mpZone: 'city:asakusa',
    exitTo: { zone: 'world', from: 'asakusa' },
    group: {
      key: 'asakusa',
      create: 'lazy',
      clear: { global: 'ShibuyaAsakusa', method: 'clear' }
    },
    loader: {
      module: 'asakusa',
      global: 'ShibuyaAsakusa',
      src: 'js/asakusa-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.0,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 72, far: 230, color: 0xf6ece0 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '아사쿠사 가미나리몬 · 나카미세 거리 & 스미다강 스카이트리',
      photoLabel: '아사쿠사 전통 거리',
      minimapLabel: 'ASAKUSA',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'city',
      exitTitle: '전철로 시부야역으로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '아사쿠사에 도착했어요! 가미나리몬과 나카미세 거리, 스미다강 너머 스카이트리를 둘러보세요.'
    },
    spawn: {
      x: 0,
      z: 40,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#c83e2b',
        accent: '#eab308',
        skyDay: '#f7ece0',
        skySunset: '#f0b889',
        skyNight: '#1d1c2e',
        fog: '#f6ece0'
      },
      pedVoicePoolId: 'asakusa_shitamachi',
      outfitSetId: 'asakusa_traditional',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 260,
        maxParticles: 110
      })
    }
  });

  // Phase 3: Kyoto Traditional Town (교토 마을) — locked until Shibuya Station
  // Shinkansen ticket quest is completed; lazy-loaded via KotobaLazy.
  register({
    id: 'kyoto',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 90,
    unlockByDefault: false,
    townId: 'kyoto',
    mpZone: 'city:kyoto',
    exitTo: { zone: 'world', from: 'kyoto' },
    group: {
      key: 'kyoto',
      create: 'lazy',
      clear: { global: 'ShibuyaKyoto', method: 'clear' }
    },
    loader: {
      module: 'kyoto',
      global: 'ShibuyaKyoto',
      src: 'js/kyoto-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.2,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 74, far: 235, color: 0xe7e1d5 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '교토 기온 마치야 · 후시미 도리이 & 료칸 · 대나무 숲',
      photoLabel: '교토 기온 거리',
      minimapLabel: 'KYOTO',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'city',
      exitTitle: '신칸센으로 시부야역으로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '교토에 도착했어요! 기온 마치야 거리와 후시미 도리이 터널, 료칸과 대나무 숲을 둘러보세요.'
    },
    spawn: {
      x: 0,
      z: 40,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#6b4c35',
        accent: '#4a7c59',
        skyDay: '#ebe6dc',
        skySunset: '#dfbfa0',
        skyNight: '#1c2422',
        fog: '#e7e1d5'
      },
      pedVoicePoolId: 'kyoto_gion',
      outfitSetId: 'kyoto_machiya',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 260,
        maxParticles: 110
      })
    }
  });

  // Phase 4: Osaka Dotonbori Town (오사카 마을) — locked until Kyoto Station
  // Hankyu/Keihan ticket quest is completed; lazy-loaded via KotobaLazy.
  register({
    id: 'osaka',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 90,
    unlockByDefault: false,
    townId: 'osaka',
    mpZone: 'city:osaka',
    exitTo: { zone: 'kyoto', from: 'osaka' },
    group: {
      key: 'osaka',
      create: 'lazy',
      clear: { global: 'ShibuyaOsaka', method: 'clear' }
    },
    loader: {
      module: 'osaka',
      global: 'ShibuyaOsaka',
      src: 'js/osaka-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.2,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 74, far: 235, color: 0xf4e3da },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '오사카 도톤보리 운하 · 에비스바시 · 상점가 아케이드 & 쿠시카츠',
      photoLabel: '오사카 도톤보리',
      minimapLabel: 'OSAKA',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'city',
      exitTitle: '한큐·게이한 전철로 교토로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '오사카 도톤보리에 도착했어요! 운하 다리와 네온 간판, 타코야키·시장 아케이드를 둘러보세요!'
    },
    spawn: {
      x: 0,
      z: 40,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#ff4d8d',
        accent: '#00d2c8',
        skyDay: '#f7e6de',
        skySunset: '#f5a97f',
        skyNight: '#161428',
        fog: '#f4e3da'
      },
      pedVoicePoolId: 'osaka_dotonbori',
      outfitSetId: 'osaka_merchant',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 260,
        maxParticles: 110
      })
    }
  });

  // Phase 5: Okinawa Kokusai-dori & Emerald Beach Town (오키나와 마을) — locked until
  // Airport Counter flight ticket quest is completed; lazy-loaded via KotobaLazy.
  register({
    id: 'okinawa',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 90,
    unlockByDefault: false,
    townId: 'okinawa',
    mpZone: 'city:okinawa',
    exitTo: { zone: 'osaka', from: 'okinawa' },
    group: {
      key: 'okinawa',
      create: 'lazy',
      clear: { global: 'ShibuyaOkinawa', method: 'clear' }
    },
    loader: {
      module: 'okinawa',
      global: 'ShibuyaOkinawa',
      src: 'js/okinawa-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.4,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 78, far: 245, color: 0xe2f5f5 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '오키나와 국제거리 · 슈리성 붉은 문 · 마키시 시장 & 에메랄드 해변',
      photoLabel: '오키나와 국제거리·해변',
      minimapLabel: 'OKINAWA',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'city',
      exitTitle: '비행기로 오사카로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '멘소레! 오키나와에 도착했어요! 국제거리, 시사상, 슈리성 붉은 문과 에메랄드 바다를 둘러보세요!'
    },
    spawn: {
      x: 0,
      z: 40,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#ff6b81',
        accent: '#00b8c8',
        sand: '#f5e6cc',
        skyDay: '#d8f4f8',
        skySunset: '#ff9f7f',
        skyNight: '#102338',
        fog: '#e2f5f5'
      },
      pedVoicePoolId: 'okinawa_kokusai',
      outfitSetId: 'okinawa_kariyushi',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 250,
        maxParticles: 110
      })
    }
  });

  // Cycle 318: Roads to Villages (마을로 가는 길 — Sumida Riverbank, Old Kaido, Okinawa Port).
  // All three road field zones share the lazy-loaded ShibuyaRoads module (js/roads-system.js),
  // use mpZone 'field:<id>', remain walkable by default (townId: 'shibuya' so walking a road
  // never auto-unlocks a locked destination village), and enforce unlockedZones gates at each end.
  register({
    id: 'road_asakusa',
    kind: 'field',
    playable: true,
    sessionPersist: true,
    sessionBound: 76,
    unlockByDefault: true,
    townId: 'shibuya',
    mpZone: 'field:road_asakusa',
    exitTo: { zone: 'outskirts', from: 'road_asakusa' },
    group: {
      key: 'road_asakusa',
      create: 'lazy',
      clear: { global: 'ShibuyaRoads', method: 'clear' }
    },
    loader: {
      module: 'roads',
      global: 'ShibuyaRoads',
      src: 'js/roads-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.60,
      dist: 17.5,
      distRange: [10, 29],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 74, far: 235, color: 0xe6f2f5 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '스미다강 강변 산책로 · 벚꽃 가로수길을 따라 아사쿠사로',
      photoLabel: '아사쿠사 강변길',
      minimapLabel: 'SUMIDA ROAD',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'door',
      exitTitle: '요요기 숲길로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '스미다강 강변 산책로에 들어섰어요! 북쪽 끝 관문에서 아사쿠사로 이어집니다.'
    },
    spawn: {
      x: 0,
      z: 46,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#4aa3c8',
        accent: '#f4a7c1',
        skyDay: '#e6f2f5',
        skySunset: '#f4c09a',
        skyNight: '#1c2a3a',
        fog: '#e6f2f5'
      },
      pedVoicePoolId: null,
      outfitSetId: null,
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 0,
        maxLandmarkGlbBytes: 0,
        maxTexturePx: 512,
        maxDrawCalls: 140,
        maxParticles: 90
      })
    }
  });

  register({
    id: 'road_kaido',
    kind: 'field',
    playable: true,
    sessionPersist: true,
    sessionBound: 78,
    unlockByDefault: true,
    townId: 'shibuya',
    mpZone: 'field:road_kaido',
    exitTo: { zone: 'outskirts', from: 'road_kaido' },
    group: {
      key: 'road_kaido',
      create: 'lazy',
      clear: { global: 'ShibuyaRoads', method: 'clear' }
    },
    loader: {
      module: 'roads',
      global: 'ShibuyaRoads',
      src: 'js/roads-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.60,
      dist: 17.8,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 74, far: 235, color: 0xebe4d6 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '도카이도·사이고쿠 옛 가도 · 교토 · 오사카 · 항구 갈림길',
      photoLabel: '교토·오사카 옛 가도',
      minimapLabel: 'OLD KAIDO',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'door',
      exitTitle: '요요기 숲길로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '삼나무가 늘어선 옛 가도(街道)에 들어섰어요! 이정표를 따라 교토·오사카·항구로 향하세요.'
    },
    spawn: {
      x: 0,
      z: 46,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#7c5a3c',
        accent: '#d97736',
        skyDay: '#ebe4d6',
        skySunset: '#e3b48c',
        skyNight: '#1d2624',
        fog: '#ebe4d6'
      },
      pedVoicePoolId: null,
      outfitSetId: null,
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 0,
        maxLandmarkGlbBytes: 0,
        maxTexturePx: 512,
        maxDrawCalls: 140,
        maxParticles: 90
      })
    }
  });

  register({
    id: 'road_okinawa_port',
    kind: 'field',
    playable: true,
    sessionPersist: true,
    sessionBound: 76,
    unlockByDefault: true,
    townId: 'shibuya',
    mpZone: 'field:road_okinawa_port',
    exitTo: { zone: 'road_kaido', from: 'road_okinawa_port' },
    group: {
      key: 'road_okinawa_port',
      create: 'lazy',
      clear: { global: 'ShibuyaRoads', method: 'clear' }
    },
    loader: {
      module: 'roads',
      global: 'ShibuyaRoads',
      src: 'js/roads-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.8,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 78, far: 245, color: 0xdff4f7 },
      lights: null,
      forceNightTheme: false,
      rainAudio: true,
      timeCycle: true
    },
    hud: {
      questLabel: '오키나와 항구 길 · 등대 & 페리 부두 · 배를 타고 오키나와로',
      photoLabel: '오키나와 항구 부두',
      minimapLabel: 'OKINAWA PORT',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'door',
      exitTitle: '옛 가도로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '바닷바람이 부는 오키나와 항구에 도착했어요! 등대 옆 부두에서 오키나와행 페리를 타세요.'
    },
    spawn: {
      x: 10,
      z: 42,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#0284c7',
        accent: '#ff6b81',
        skyDay: '#dff4f7',
        skySunset: '#f7ad86',
        skyNight: '#12243a',
        fog: '#dff4f7'
      },
      pedVoicePoolId: null,
      outfitSetId: null,
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 0,
        maxLandmarkGlbBytes: 0,
        maxTexturePx: 512,
        maxDrawCalls: 140,
        maxParticles: 90
      })
    }
  });

  // Phase 6: Sapporo Odori Snow Festival & Susukino Winter Village (삿포로 마을 · city:sapporo).
  // Locked by default in unlockedZones until the Naha/Osaka Airport Counter winter flight ticket
  // quest is completed; lazy-loaded via KotobaLazy.
  register({
    id: 'sapporo',
    kind: 'city',
    playable: true,
    sessionPersist: true,
    sessionBound: 76,
    unlockByDefault: false,
    townId: 'sapporo',
    mpZone: 'city:sapporo',
    exitTo: { zone: 'okinawa', from: 'sapporo' },
    group: {
      key: 'sapporo',
      create: 'lazy',
      clear: { global: 'ShibuyaSapporo', method: 'clear' }
    },
    loader: {
      module: 'sapporo',
      global: 'ShibuyaSapporo',
      src: 'js/sapporo-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.56,
      dist: 17.5,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 78, far: 245, color: 0xe6f2fa },
      lights: null,
      forceNightTheme: false,
      rainAudio: false,
      timeCycle: true
    },
    hud: {
      questLabel: '삿포로 오도리 눈 축제 · TV타워 · 스스키노 네온 · 라멘 골목 & 시계탑',
      photoLabel: '삿포로 오도리·스스키노',
      minimapLabel: 'SAPPORO',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'city',
      exitTitle: '비행기로 오키나와로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '겨울 삿포로에 도착했어요! 오도리 공원 눈 조각, TV타워, 스스키노 네온과 라멘 골목을 둘러보세요!'
    },
    spawn: {
      x: 0,
      z: 40,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#7cc4e8',
        accent: '#f6a84c',
        snow: '#f4f9fd',
        skyDay: '#e6f3fb',
        skySunset: '#f0b89e',
        skyNight: '#0e1d30',
        fog: '#e6f2fa'
      },
      pedVoicePoolId: 'sapporo_odori',
      outfitSetId: 'sapporo_winter',
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 2 * 1024 * 1024,
        maxLandmarkGlbBytes: 500 * 1024,
        maxTexturePx: 512,
        maxDrawCalls: 255,
        maxParticles: 110
      })
    }
  });

  // Phase 6: Sapporo Snow Trail Road (삿포로 설원 눈길 · field:road_sapporo_snow).
  // Branches east from Old Kaido (road_kaido) to Sapporo's snow gate (unlock gate enforced).
  register({
    id: 'road_sapporo_snow',
    kind: 'field',
    playable: true,
    sessionPersist: true,
    sessionBound: 76,
    unlockByDefault: true,
    townId: 'shibuya',
    mpZone: 'field:road_sapporo_snow',
    exitTo: { zone: 'road_kaido', from: 'road_sapporo_snow' },
    group: {
      key: 'road_sapporo_snow',
      create: 'lazy',
      clear: { global: 'ShibuyaRoads', method: 'clear' }
    },
    loader: {
      module: 'roads',
      global: 'ShibuyaRoads',
      src: 'js/roads-system.js',
      requiresRpg: false,
      rpgRequired: false
    },
    camera: {
      mode: 'orbit',
      yaw: 0,
      pitch: 0.58,
      dist: 17.8,
      distRange: [10, 30],
      snap: true
    },
    lighting: {
      mode: 'timeOfDay',
      skyVisible: true,
      fog: { near: 74, far: 235, color: 0xe8f3fb },
      lights: null,
      forceNightTheme: false,
      rainAudio: false,
      timeCycle: true
    },
    hud: {
      questLabel: '삿포로 설원 눈길 · 자작나무 눈숲과 얼음 개울을 지나 삿포로로',
      photoLabel: '삿포로 설원 눈길',
      minimapLabel: 'SNOW TRAIL',
      showHud: true,
      showMinimap: true,
      showJoystick: true,
      showBossHud: false,
      showPurgeHud: false,
      showPurgeCrosshair: false,
      showExitBtn: true,
      exitIcon: 'door',
      exitTitle: '옛 가도로 돌아가기',
      attackJp: '斬',
      attackSub: 'SLASH',
      showHero: true,
      showPet: true,
      showGauntlet: false,
      hideNpcLabels: true,
      hideChatBubbles: true,
      hideWorldMarkers: true,
      hideContextBtn: false,
      hideGpsBanner: false,
      closeModals: true,
      useDoorFade: true,
      defaultToast: '눈이 소복이 쌓인 삿포로 설원 길에 들어섰어요! 북쪽 설원 관문에서 삿포로로 이어집니다.'
    },
    spawn: {
      x: 0,
      z: 46,
      yaw: Math.PI,
      resolveCollision: false,
      petOffset: { x: 1.2, z: 0.7 }
    },
    bgm: 'explore',
    theme: {
      palette: {
        primary: '#93c5fd',
        accent: '#f6a84c',
        skyDay: '#e8f3fb',
        skySunset: '#f0c4a8',
        skyNight: '#0f1d32',
        fog: '#e8f3fb'
      },
      pedVoicePoolId: null,
      outfitSetId: null,
      assetBudget: cloneAssetBudget({
        maxGlbBytes: 0,
        maxLandmarkGlbBytes: 0,
        maxTexturePx: 512,
        maxDrawCalls: 140,
        maxParticles: 90
      })
    }
  });

  function get(id) {
    return (typeof id === 'string' && DEFS[id]) ? DEFS[id] : null;
  }
  function has(id) { return !!get(id); }
  function ids() { return ORDER.slice(); }
  function list() { return ORDER.map(function (k) { return DEFS[k]; }); }
  function playableIds() {
    return ORDER.filter(function (k) { return DEFS[k].playable; });
  }
  function sessionZones() {
    return ORDER.filter(function (k) { return DEFS[k].sessionPersist; });
  }
  function isSessionZone(id) {
    var d = get(id);
    return !!(d && d.sessionPersist);
  }
  function defaultUnlockedZones() {
    return ORDER.filter(function (k) { return DEFS[k].unlockByDefault; });
  }
  function defaultTownProgressEntry(isDefaultTown) {
    return {
      unlocked: !!isDefaultTown,
      visited: !!isDefaultTown,
      waypointUnlocked: !!isDefaultTown,
      questsDone: 0,
      npcsMet: 0,
      maxDungeonFloor: 0,
      bossDefeated: false
    };
  }
  function defaultTownProgress() {
    return { shibuya: defaultTownProgressEntry(true) };
  }

  // Save/session migration helpers: legacy saves without unlockedZones or
  // townProgress cleanly receive the Shibuya defaults without losing data.
  function sanitizeUnlockedZones(raw) {
    var defaults = defaultUnlockedZones();
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < defaults.length; i++) {
      seen[defaults[i]] = true;
      out.push(defaults[i]);
    }
    if (Array.isArray(raw)) {
      for (var j = 0; j < raw.length && out.length < 64; j++) {
        var z = typeof raw[j] === 'string' ? raw[j].trim() : '';
        if (!z || seen[z]) continue;
        if (ZONE_ID_RE.test(z) || MP_ZONE_RE.test(z)) {
          seen[z] = true;
          out.push(z);
        }
      }
    }
    return out;
  }

  function cleanCount(v, max) {
    var n = Math.floor(Number(v));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(max, n);
  }

  function sanitizeTownProgress(raw) {
    var out = defaultTownProgress();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
    var keys = Object.keys(raw);
    var count = 1; // shibuya already seeded
    for (var i = 0; i < keys.length; i++) {
      var k = typeof keys[i] === 'string' ? keys[i].trim() : '';
      if (!ZONE_ID_RE.test(k)) continue;
      if (k !== 'shibuya' && count >= 32) break;
      var entry = raw[keys[i]];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      var isShibuya = k === 'shibuya';
      out[k] = {
        unlocked: isShibuya ? true : entry.unlocked === true,
        visited: isShibuya ? true : entry.visited === true,
        waypointUnlocked: isShibuya ? true : entry.waypointUnlocked === true,
        questsDone: cleanCount(entry.questsDone, 10000),
        npcsMet: cleanCount(entry.npcsMet, 10000),
        maxDungeonFloor: cleanCount(entry.maxDungeonFloor, 100),
        bossDefeated: entry.bossDefeated === true
      };
      if (!isShibuya) count++;
    }
    return out;
  }

  // Resolve multiplayer zone string from the table, matching multiplayer.js
  // mpZoneOf(mode, shopId, dungeonFloor, dungeonId) for all legacy modes and
  // supporting multi-dungeon zones (e.g. fushimi -> 'dungeon:fushimi') and
  // future zones (e.g. harajuku -> 'city:harajuku') automatically.
  function mpZoneFor(zoneId, ctx) {
    var d = get(zoneId);
    if (!d) return 'city';
    var c = ctx || {};
    if (d.mpZoneParam === 'shopId') {
      var sid = c.shopId || (c.activeShop && c.activeShop.id) || '?';
      return d.mpZone + ':' + sid;
    }
    if (d.mpZoneParam === 'dungeonFloor') {
      if (c.dungeonId && c.dungeonId !== 'shibuya') {
        var safeDng = String(c.dungeonId).replace(/[^A-Za-z0-9_-]/g, '');
        if (safeDng) return d.mpZone + ':' + safeDng;
      }
      var fl = c.dungeonFloor || c.floor || 1;
      return d.mpZone + ':' + fl;
    }
    return d.mpZone || 'city';
  }

  // Pure transition planner used by game.js enterZone(id, opts).
  // Computes group visibility toggles, other-zone clear targets, camera
  // parameters, lighting/fog plan, HUD flags/labels, toast, BGM, and mpZone.
  function resolveZoneTransition(zoneId, opts) {
    var def = get(zoneId);
    if (!def || !def.playable) return null;
    var o = opts || {};
    var targetGroupKey = def.group && def.group.key ? def.group.key : null;

    var hideGroupKeys = [];
    var clearTargets = [];
    var seenGroup = Object.create(null);
    for (var i = 0; i < ORDER.length; i++) {
      var other = DEFS[ORDER[i]];
      var ok = other.group && other.group.key;
      if (ok && ok !== targetGroupKey && !seenGroup[ok]) {
        seenGroup[ok] = true;
        hideGroupKeys.push(ok);
      }
      if (other.id !== def.id && other.group && other.group.clear) {
        clearTargets.push({
          zoneId: other.id,
          groupKey: ok,
          global: other.group.clear.global,
          method: other.group.clear.method
        });
      }
    }

    var isBossFloor = !!o.bossFloor;
    var camDef = def.camera;
    var pitch = (isBossFloor && camDef.bossPitch != null) ? camDef.bossPitch : camDef.pitch;
    var dist = (isBossFloor && camDef.bossDist != null) ? camDef.bossDist : camDef.dist;
    if (dist === 'controls') {
      dist = Number.isFinite(o.controlsCamDist) ? o.controlsCamDist : null;
    }
    var camOverride = o.camera || null;
    var cameraPlan = {
      mode: camDef.mode,
      keep: !!o.keepCamera,
      yaw: camOverride && camOverride.yaw !== undefined ? camOverride.yaw : camDef.yaw,
      pitch: camOverride && camOverride.pitch !== undefined ? camOverride.pitch : pitch,
      dist: camOverride && camOverride.dist !== undefined ? camOverride.dist : dist,
      snap: o.snapCamera !== undefined ? !!o.snapCamera : !!camDef.snap
    };

    var lgtDef = def.lighting;
    var lgtOverride = o.lighting || null;
    var lightingPlan = {
      mode: o.skipTimeOfDay ? 'inherit' : lgtDef.mode,
      skyVisible: lgtDef.skyVisible,
      fog: lgtDef.fog ? {
        near: (lgtOverride && lgtOverride.fogNear != null) ? lgtOverride.fogNear : lgtDef.fog.near,
        far: (lgtOverride && lgtOverride.fogFar != null) ? lgtOverride.fogFar : lgtDef.fog.far,
        color: (lgtOverride && lgtOverride.fogColor != null) ? lgtOverride.fogColor : lgtDef.fog.color
      } : null,
      lights: lgtDef.lights ? {
        hemiIntensity: lgtDef.lights.hemiIntensity,
        dirIntensity: lgtDef.lights.dirIntensity,
        rimIntensity: lgtDef.lights.rimIntensity,
        signWarm: lgtDef.lights.signWarm ? {
          color: (lgtOverride && lgtOverride.signWarmColor != null)
            ? lgtOverride.signWarmColor : lgtDef.lights.signWarm.color,
          intensity: lgtDef.lights.signWarm.intensity,
          distance: lgtDef.lights.signWarm.distance
        } : null,
        signRose: lgtDef.lights.signRose ? {
          color: lgtDef.lights.signRose.color,
          intensity: lgtDef.lights.signRose.intensity,
          distance: lgtDef.lights.signRose.distance
        } : null
      } : null,
      forceNightTheme: !!lgtDef.forceNightTheme
    };

    var hDef = def.hud;
    var hudPlan = {
      showHud: hDef.showHud,
      showMinimap: hDef.showMinimap,
      minimapLabel: o.minimapLabel !== undefined ? o.minimapLabel : hDef.minimapLabel,
      showJoystick: hDef.showJoystick,
      showBossHud: o.showBossHud !== undefined ? !!o.showBossHud : hDef.showBossHud,
      showPurgeHud: hDef.showPurgeHud,
      showPurgeCrosshair: hDef.showPurgeCrosshair,
      showExitBtn: o.showExitBtn !== undefined ? !!o.showExitBtn : hDef.showExitBtn, // cycle 732: per-floor override
      exitIcon: hDef.exitIcon,
      exitTitle: o.exitTitle !== undefined ? o.exitTitle : hDef.exitTitle,
      attackJp: hDef.attackJp,
      attackSub: hDef.attackSub,
      questLabel: o.questLabel !== undefined ? o.questLabel : hDef.questLabel,
      showHero: hDef.showHero,
      showPet: hDef.showPet,
      showGauntlet: hDef.showGauntlet,
      hideNpcLabels: hDef.hideNpcLabels,
      hideChatBubbles: hDef.hideChatBubbles,
      hideWorldMarkers: hDef.hideWorldMarkers,
      hideContextBtn: hDef.hideContextBtn,
      hideGpsBanner: hDef.hideGpsBanner,
      closeModals: o.skipModalClose ? false : hDef.closeModals,
      useDoorFade: o.useDoorFade !== undefined ? !!o.useDoorFade : hDef.useDoorFade
    };

    var toastText = o.toast !== undefined ? o.toast : hDef.defaultToast;
    var toastPlan = toastText ? { text: toastText, duration: o.toastDuration } : null;

    return {
      id: def.id,
      def: def,
      visibleGroupKey: targetGroupKey,
      hideGroupKeys: hideGroupKeys,
      clearTargets: clearTargets,
      camera: cameraPlan,
      lighting: lightingPlan,
      hud: hudPlan,
      toast: toastPlan,
      bgm: def.bgm,
      mpZone: mpZoneFor(def.id, {
        shopId: o.shopId || (o.shop && o.shop.id) || null,
        dungeonFloor: o.dungeonFloor || o.floor || null,
        dungeonId: o.dungeonId || null
      }),
      loader: def.loader
    };
  }

  var api = {
    MP_ZONE_RE: MP_ZONE_RE,
    ZONE_ID_RE: ZONE_ID_RE,
    DEFAULT_ASSET_BUDGET: DEFAULT_ASSET_BUDGET,
    DEFS: DEFS,
    get: get,
    has: has,
    ids: ids,
    list: list,
    playableIds: playableIds,
    sessionZones: sessionZones,
    isSessionZone: isSessionZone,
    defaultUnlockedZones: defaultUnlockedZones,
    defaultTownProgress: defaultTownProgress,
    defaultTownProgressEntry: defaultTownProgressEntry,
    sanitizeUnlockedZones: sanitizeUnlockedZones,
    sanitizeTownProgress: sanitizeTownProgress,
    isValidMpZone: isValidMpZone,
    mpZoneFor: mpZoneFor,
    register: register,
    resolveZoneTransition: resolveZoneTransition
  };

  if (typeof window !== 'undefined') window.KotobaZones = api;
  if (typeof globalThis !== 'undefined') globalThis.KotobaZones = api;
})();
