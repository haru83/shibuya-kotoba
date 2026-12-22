// Cycle 185: multiplayer stage 1 — presence (Supabase Realtime).
//
// Same-map players appear as avatars with nickname labels; position,
// facing and walk state sync over a Realtime broadcast channel while
// presence tracks who is online. Combat, economy and FSRS stay
// local (roadmap). Chat is stage 2 — the channel already reserves
// the 'chat' broadcast event name so it can be added without a
// protocol break.
//
// The feature is fully off until js/multiplayer-config.js carries a
// Supabase URL + anon key: no network, no HUD pill, no behaviour
// change. supabase-js is vendored and lazy-loaded only when configured
// and enabled, so single-player boot pays nothing.
(function () {
  'use strict';

  /*MP-CORE-START*/
  // ---- Pure core (no DOM/THREE; stub-tested with a mock hub) ----
  var MP_PALETTE = [0xe2604f, 0x4f8fe2, 0x59a96a, 0xe2a63d, 0x9a6ae0,
    0xe26aa5, 0x3db8b0, 0xd94f70, 0x7a9e43, 0x5a6ee0];
  var MP_NICK_HEADS = ['시부야', '코토바', '왕왕', '라멘', '사쿠라', '하치코',
    '스크램블', '요요기', '하라주쿠', '도쿄', '벚꽃', '고양이'];
  var MP_NICK_TAILS = ['여행자', '학생', '탐험가', '수집가', '산책러', '모험가',
    '유학생', '단골', '손님', '친구'];

  function mpHash(str) {
    var h = 2166136261;
    var s = String(str || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mpColorForId(id) { return MP_PALETTE[mpHash(id) % MP_PALETTE.length]; }
  function mpRandomNickname(rng) {
    var r = typeof rng === 'function' ? rng : Math.random;
    var head = MP_NICK_HEADS[Math.floor(r() * MP_NICK_HEADS.length) % MP_NICK_HEADS.length];
    var tail = MP_NICK_TAILS[Math.floor(r() * MP_NICK_TAILS.length) % MP_NICK_TAILS.length];
    return head + tail + Math.floor(r() * 90 + 10);
  }
  // Nicknames render into canvas labels and toasts: strip markup and
  // control characters, cap length, never return empty.
  function mpSanitizeNickname(raw, rng) {
    var s = String(raw == null ? '' : raw)
      .replace(/[<>&"'`\\]/g, '')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 12)
      .trim();
    return s || mpRandomNickname(rng);
  }
  // Zone groups share one coordinate space. City modes (world, boss,
  // dialogue, phone) see each other; interiors/outskirts/dungeon
  // floors only see players in the same place.
  function mpZoneOf(mode, shopId, dungeonFloor) {
    if (mode === 'interior') return 'shop:' + (shopId || '?');
    if (mode === 'outskirts') return 'outskirts';
    if (mode === 'dungeon') return 'dungeon:' + (dungeonFloor || 1);
    if (mode === 'purge') return 'purge';
    return 'city';
  }
  function mpClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function mpRound2(v) { return Math.round(v * 100) / 100; }
  function mpEncodePos(selfId, p, zone, speed) {
    return {
      id: selfId,
      x: mpRound2(p.x), y: mpRound2(p.y || 0), z: mpRound2(p.z),
      yaw: mpRound2(p.yaw || 0), spd: mpRound2(mpClamp(speed || 0, 0, 30)),
      zone: zone
    };
  }
  // Remote payloads are untrusted: validate + clamp everything.
  function mpDecodePos(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var id = typeof raw.id === 'string' ? raw.id.slice(0, 64) : '';
    if (!id) return null;
    var nums = [raw.x, raw.y, raw.z, raw.yaw, raw.spd];
    for (var i = 0; i < nums.length; i++) {
      if (typeof nums[i] !== 'number' || !Number.isFinite(nums[i])) return null;
    }
    var zone = typeof raw.zone === 'string' && /^[a-z]+(:[A-Za-z0-9_-]+)?$/.test(raw.zone)
      ? raw.zone : 'city';
    return {
      id: id,
      x: mpClamp(raw.x, -400, 400), y: mpClamp(raw.y, 0, 30),
      z: mpClamp(raw.z, -400, 400), yaw: raw.yaw,
      spd: mpClamp(raw.spd, 0, 30), zone: zone
    };
  }
  function mpLerpAngle(a, b, t) {
    var d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return a + d * t;
  }
  // One remote player's render state: exponential smoothing toward
  // the latest broadcast, short velocity extrapolation between
  // packets, snap on teleports.
  function MpRemoteTrack() {
    this.x = 0; this.y = 0; this.z = 0; this.yaw = 0;
    this.tx = 0; this.ty = 0; this.tz = 0; this.tyaw = 0;
    this.vx = 0; this.vz = 0; this.speed = 0;
    this.walkPhase = 0; this.animAmp = 0;
    this.hasPos = false; this.lastPacketAt = 0; this.zone = 'city';
  }
  MpRemoteTrack.prototype.push = function (pos, nowMs) {
    if (!this.hasPos) {
      this.x = this.tx = pos.x; this.y = this.ty = pos.y;
      this.z = this.tz = pos.z; this.yaw = this.tyaw = pos.yaw;
      this.hasPos = true;
    } else {
      var dt = Math.max(0.016, (nowMs - this.lastPacketAt) / 1000);
      var nvx = (pos.x - this.tx) / dt;
      var nvz = (pos.z - this.tz) / dt;
      // Blend velocity so one jittery packet cannot fling the avatar.
      this.vx = this.vx * 0.5 + mpClamp(nvx, -20, 20) * 0.5;
      this.vz = this.vz * 0.5 + mpClamp(nvz, -20, 20) * 0.5;
      this.tx = pos.x; this.ty = pos.y; this.tz = pos.z; this.tyaw = pos.yaw;
      if (Math.hypot(pos.x - this.x, pos.z - this.z) > 15) {
        this.x = pos.x; this.y = pos.y; this.z = pos.z; this.yaw = pos.yaw;
        this.vx = 0; this.vz = 0;
      }
    }
    this.zone = pos.zone;
    this.lastPacketAt = nowMs;
  };
  MpRemoteTrack.prototype.update = function (dt, nowMs) {
    if (!this.hasPos) return;
    var age = Math.max(0, (nowMs - this.lastPacketAt) / 1000);
    // Extrapolate briefly between packets, then fade the extrapolation
    // back out so a stopped player settles on their last real position
    // instead of overshooting until the next heartbeat.
    var ext = age <= 0.25 ? age : Math.max(0, 0.5 - age);
    var gx = this.tx + this.vx * ext;
    var gz = this.tz + this.vz * ext;
    var k = 1 - Math.exp(-dt * 10);
    var px = this.x, pz = this.z;
    this.x += (gx - this.x) * k;
    this.z += (gz - this.z) * k;
    this.y += (this.ty - this.y) * k;
    this.yaw = mpLerpAngle(this.yaw, this.tyaw, Math.min(1, dt * 12));
    var moved = dt > 0 ? Math.hypot(this.x - px, this.z - pz) / dt : 0;
    this.speed += (moved - this.speed) * Math.min(1, dt * 8);
    if (this.speed > 0.15) {
      this.walkPhase += dt * (4 + this.speed * 1.6);
      this.animAmp += (mpClamp(this.speed / 6, 0.25, 0.85) - this.animAmp) * Math.min(1, dt * 8);
    } else {
      this.animAmp += (0 - this.animAmp) * Math.min(1, dt * 8);
    }
  };
  // Send throttle: 10Hz while moving/turning, 1s heartbeat, instant
  // on zone change.
  function mpShouldSend(nowMs, last, cur) {
    if (!last) return true;
    if (cur.zone !== last.zone) return true;
    var elapsed = nowMs - last.at;
    if (elapsed >= 1000) return true;
    if (elapsed < 100) return false;
    var moved = Math.hypot(cur.x - last.x, cur.z - last.z);
    var turned = Math.abs(mpLerpAngle(last.yaw, cur.yaw, 1) - last.yaw);
    return moved > 0.05 || turned > 0.08 || Math.abs((cur.y || 0) - (last.y || 0)) > 0.05;
  }
  // Session: peer table over a transport with presence + broadcast.
  // transport = { sendPresence(meta), sendBroadcast(event, payload),
  //               onPresence(cb), onBroadcast(cb), close() }
  // presence events: {type:'sync', peers:[meta]} {type:'join', meta}
  //                  {type:'leave', id}
  // meta = {id, nick, color, zone}
  function MpSession(opts) {
    this.selfId = opts.selfId;
    this.transport = opts.transport;
    this.onPeerJoin = opts.onPeerJoin || function () {};
    this.onPeerLeave = opts.onPeerLeave || function () {};
    this.onCount = opts.onCount || function () {};
    this.peers = new Map();
    this.lastSent = null;
    this.closed = false;
    var self = this;
    this.transport.onPresence(function (ev) { self.handlePresence(ev); });
    this.transport.onBroadcast(function (event, payload) {
      if (event === 'pos') self.handlePos(payload, Date.now());
      // 'chat' is reserved for stage 2 (nearby speech bubbles).
    });
  }
  MpSession.prototype.upsertPeer = function (meta) {
    if (!meta || !meta.id || meta.id === this.selfId) return null;
    var peer = this.peers.get(meta.id);
    var isNew = !peer;
    if (isNew) {
      peer = { id: meta.id, track: new MpRemoteTrack() };
      this.peers.set(meta.id, peer);
    }
    peer.nick = mpSanitizeNickname(meta.nick);
    peer.color = typeof meta.color === 'number' ? meta.color : mpColorForId(meta.id);
    if (meta.zone) peer.track.zone = meta.zone;
    if (isNew) this.onPeerJoin(peer);
    return peer;
  };
  MpSession.prototype.handlePresence = function (ev) {
    if (!ev || this.closed) return;
    if (ev.type === 'sync') {
      var seen = new Set();
      var list = Array.isArray(ev.peers) ? ev.peers : [];
      for (var i = 0; i < list.length; i++) {
        if (list[i] && list[i].id) seen.add(list[i].id);
        this.upsertPeer(list[i]);
      }
      var self = this;
      Array.from(this.peers.keys()).forEach(function (id) {
        if (!seen.has(id)) self.removePeer(id);
      });
    } else if (ev.type === 'join') {
      var joined = this.upsertPeer(ev.meta);
      // Answer a newcomer with our position at once so they do not
      // wait for the next heartbeat to see us.
      if (joined && this.lastSent) {
        this.transport.sendBroadcast('pos', this.lastSent.payload);
      }
    } else if (ev.type === 'leave') {
      this.removePeer(ev.id);
    }
    this.onCount(this.peers.size + 1);
  };
  MpSession.prototype.removePeer = function (id) {
    var peer = this.peers.get(id);
    if (!peer) return;
    this.peers.delete(id);
    this.onPeerLeave(peer);
  };
  MpSession.prototype.handlePos = function (raw, nowMs) {
    if (this.closed) return;
    var pos = mpDecodePos(raw);
    if (!pos || pos.id === this.selfId) return;
    var peer = this.peers.get(pos.id) || this.upsertPeer({ id: pos.id, zone: pos.zone });
    if (peer) peer.track.push(pos, nowMs);
  };
  // Returns true when a packet went out.
  MpSession.prototype.maybeSendPos = function (nowMs, p, zone, speed) {
    if (this.closed) return false;
    var cur = { x: p.x, y: p.y || 0, z: p.z, yaw: p.yaw || 0, zone: zone, at: nowMs };
    if (!mpShouldSend(nowMs, this.lastSent, cur)) return false;
    cur.payload = mpEncodePos(this.selfId, p, zone, speed);
    this.lastSent = cur;
    this.transport.sendBroadcast('pos', cur.payload);
    return true;
  };
  MpSession.prototype.close = function () {
    this.closed = true;
    var self = this;
    Array.from(this.peers.values()).forEach(function (peer) { self.onPeerLeave(peer); });
    this.peers.clear();
    if (this.transport.close) this.transport.close();
  };
  var MpCore = {
    PALETTE: MP_PALETTE, hash: mpHash, colorForId: mpColorForId,
    randomNickname: mpRandomNickname, sanitizeNickname: mpSanitizeNickname,
    zoneOf: mpZoneOf, encodePos: mpEncodePos, decodePos: mpDecodePos,
    lerpAngle: mpLerpAngle, RemoteTrack: MpRemoteTrack,
    shouldSend: mpShouldSend, Session: MpSession
  };
  /*MP-CORE-END*/

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = MpCore;
    return;
  }
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  // ---- Browser client ----
  var config = window.KotobaMultiplayerConfig || {};
  var configured = !!(config.supabaseUrl && config.supabaseAnonKey);
  var SETTINGS_KEY = 'kotoba_mp_v1';
  var ID_KEY = 'kotoba_mp_id';

  function loadSettings() {
    try {
      var raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null') || {};
      return {
        enabled: raw.enabled !== false,
        nick: mpSanitizeNickname(raw.nick)
      };
    } catch (e) {
      return { enabled: true, nick: mpRandomNickname() };
    }
  }
  var settings = loadSettings();
  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (e) { /* private mode */ }
  }
  function selfId() {
    try {
      var id = localStorage.getItem(ID_KEY);
      if (!id) {
        id = 'g-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
        localStorage.setItem(ID_KEY, id);
      }
      return id;
    } catch (e) {
      return 'g-' + Math.random().toString(36).slice(2, 12);
    }
  }
  var myId = selfId();
  var myColor = mpColorForId(myId);

  var status = configured ? 'idle' : 'unconfigured'; // idle|connecting|online|offline|off|unconfigured
  var session = null;
  var supabaseClient = null;
  var channel = null;
  var retryTimer = 0;
  var retryDelay = 2000;
  var started = false; // becomes true once the player leaves the title
  var lastZone = 'city';
  var onlineCount = 1;
  var meshes = new Map(); // peer id -> {hero, label, ring}
  var debugPeers = new Map(); // capture/QA injection, never networked

  // ---- DOM: HUD pill + settings section ----
  var pill = null, statusEl = null, toggleBtn = null, nickInput = null;
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function buildUi() {
    var rightTop = document.querySelector('.hud-right-top');
    if (rightTop && !pill) {
      pill = el('div', 'mp-pill hidden');
      pill.id = 'mp-pill';
      pill.setAttribute('role', 'status');
      var utility = rightTop.querySelector('.utility-row');
      if (utility && utility.nextSibling) rightTop.insertBefore(pill, utility.nextSibling);
      else rightTop.appendChild(pill);
    }
    var panel = document.getElementById('controls-panel');
    if (panel && !toggleBtn) {
      var section = el('div', 'mp-settings');
      section.appendChild(el('div', 'controls-title', '멀티플레이어'));
      toggleBtn = el('button', 'controls-toggle', '');
      toggleBtn.type = 'button';
      toggleBtn.id = 'btn-mp-toggle';
      toggleBtn.addEventListener('click', function () {
        if (!configured) return;
        settings.enabled = !settings.enabled;
        saveSettings();
        if (settings.enabled) connect();
        else disconnect('off');
        renderSettings();
      });
      section.appendChild(toggleBtn);
      var row = el('div', 'mp-nick-row');
      nickInput = document.createElement('input');
      nickInput.type = 'text';
      nickInput.id = 'mp-nick-input';
      nickInput.maxLength = 12;
      nickInput.value = settings.nick;
      nickInput.setAttribute('aria-label', '닉네임');
      nickInput.placeholder = '닉네임';
      var saveBtn = el('button', 'controls-toggle mp-nick-save', '닉네임 저장');
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', function () {
        settings.nick = mpSanitizeNickname(nickInput.value);
        nickInput.value = settings.nick;
        saveSettings();
        if (channel && status === 'online') trackPresence();
        toast('닉네임을 ' + settings.nick + '(으)로 바꿨어요');
      });
      row.appendChild(nickInput);
      row.appendChild(saveBtn);
      section.appendChild(row);
      statusEl = el('div', 'controls-hint mp-status');
      statusEl.id = 'mp-status';
      section.appendChild(statusEl);
      var reset = document.getElementById('btn-controls-reset');
      if (reset) panel.insertBefore(section, reset);
      else panel.appendChild(section);
    }
    renderSettings();
  }
  function statusText() {
    if (!configured) return '서버 설정 대기 중이에요. Supabase 프로젝트를 연결하면 같은 맵의 다른 플레이어가 보여요.';
    if (!settings.enabled) return '멀티플레이어가 꺼져 있어요.';
    if (status === 'online') return '접속 중 · 같은 맵에 ' + onlineCount + '명 있어요. 닉네임은 다른 플레이어에게 보여요.';
    if (status === 'connecting') return '서버에 연결하는 중이에요…';
    if (status === 'offline') return '연결이 끊겼어요. 자동으로 다시 연결해요.';
    return '게임을 시작하면 접속해요.';
  }
  function renderSettings() {
    if (toggleBtn) {
      toggleBtn.textContent = '멀티플레이어 ' + (settings.enabled && configured ? '켜짐' : '꺼짐');
      toggleBtn.classList.toggle('active', settings.enabled && configured);
      toggleBtn.setAttribute('aria-pressed', String(settings.enabled && configured));
      toggleBtn.disabled = !configured;
    }
    if (statusEl) statusEl.textContent = statusText();
    if (pill) {
      var show = configured && settings.enabled && status === 'online' && started;
      pill.classList.toggle('hidden', !show);
      if (show) pill.textContent = '👥 ' + onlineCount + '명 접속 중';
    }
  }
  function toast(msg) {
    if (window.KotobaGame && window.KotobaGame.showToast) window.KotobaGame.showToast(msg);
  }

  // ---- Remote avatar meshes ----
  function makeNameSprite(nick, color) {
    var canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    var ctx = canvas.getContext('2d');
    var label = String(nick || '').slice(0, 12);
    ctx.font = '700 30px system-ui, sans-serif';
    var w = Math.min(240, Math.max(70, ctx.measureText(label).width + 36));
    var x = (256 - w) / 2;
    ctx.fillStyle = 'rgba(255,253,247,0.92)';
    ctx.strokeStyle = '#' + color.toString(16).padStart(6, '0');
    ctx.lineWidth = 4;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, 10, w, 44, 22);
    else ctx.rect(x, 10, w, 44);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3428';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 33);
    var tex = new THREE.CanvasTexture(canvas);
    var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthTest: false
    }));
    sprite.scale.set(3.2, 0.8, 1);
    sprite.position.y = 2.45;
    sprite.renderOrder = 20;
    return sprite;
  }
  function ensureMesh(peer) {
    var m = meshes.get(peer.id);
    if (m) {
      if (m.nick !== peer.nick) {
        m.hero.root.remove(m.label);
        disposeObject(m.label);
        m.label = makeNameSprite(peer.nick, peer.color);
        m.hero.root.add(m.label);
        m.nick = peer.nick;
      }
      return m;
    }
    var scene = window.KotobaGame && window.KotobaGame.getScene
      ? window.KotobaGame.getScene() : null;
    if (!scene || !window.KotobaToon || !window.KotobaToon.buildProtagonist3D) return null;
    var hero = window.KotobaToon.buildProtagonist3D();
    if (hero.katanaGroup) hero.katanaGroup.visible = false;
    if (hero.drone) hero.drone.visible = false;
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 28),
      new THREE.MeshBasicMaterial({
        color: peer.color, transparent: true, opacity: 0.85,
        side: THREE.DoubleSide, depthWrite: false
      }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    hero.root.add(ring);
    var label = makeNameSprite(peer.nick, peer.color);
    hero.root.add(label);
    hero.root.visible = false;
    scene.add(hero.root);
    m = { hero: hero, label: label, ring: ring, nick: peer.nick };
    meshes.set(peer.id, m);
    return m;
  }
  function disposeObject(obj) {
    obj.traverse(function (node) {
      if (node.geometry) node.geometry.dispose();
      if (node.material) {
        var mats = Array.isArray(node.material) ? node.material : [node.material];
        mats.forEach(function (mat) {
          if (mat.map) mat.map.dispose();
          mat.dispose();
        });
      }
    });
  }
  function removeMesh(id) {
    var m = meshes.get(id);
    if (!m) return;
    meshes.delete(id);
    if (m.hero.root.parent) m.hero.root.parent.remove(m.hero.root);
    disposeObject(m.hero.root);
  }

  // ---- Supabase transport ----
  var scriptVersion = '';
  try {
    var m = document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/);
    if (m) scriptVersion = '?v=' + m[1];
  } catch (e) { /* unversioned */ }
  function loadSupabaseSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      // Vendored locally (js/lib/supabase.min.js): no CDN dependency,
      // works offline after first fetch, lazy so boot pays nothing.
      s.src = 'js/lib/supabase.min.js' + scriptVersion;
      s.async = true;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('supabase sdk load failed')); };
      document.head.appendChild(s);
    });
  }
  function presenceMeta() {
    return { id: myId, nick: settings.nick, color: myColor, zone: lastZone };
  }
  function trackPresence() {
    if (channel) channel.track(presenceMeta()).catch(function () {});
  }
  function flattenPresence(state) {
    var out = [];
    Object.keys(state || {}).forEach(function (key) {
      (state[key] || []).forEach(function (meta) {
        if (meta && meta.id) out.push(meta);
      });
    });
    return out;
  }
  function connect() {
    if (!configured || !settings.enabled || session || status === 'connecting') return;
    status = 'connecting';
    renderSettings();
    loadSupabaseSdk().then(function () {
      if (!settings.enabled) { status = 'off'; renderSettings(); return; }
      if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabaseAnonKey, {
          auth: { persistSession: false, autoRefreshToken: false }
        });
      }
      var presenceCb = null, broadcastCb = null;
      channel = supabaseClient.channel(config.channel || 'shibuya-presence-v1', {
        config: { presence: { key: myId }, broadcast: { self: false, ack: false } }
      });
      var transport = {
        sendPresence: function () { trackPresence(); },
        sendBroadcast: function (event, payload) {
          if (channel) channel.send({ type: 'broadcast', event: event, payload: payload })
            .catch(function () {});
        },
        onPresence: function (cb) { presenceCb = cb; },
        onBroadcast: function (cb) { broadcastCb = cb; },
        close: function () {
          if (channel && supabaseClient) supabaseClient.removeChannel(channel);
          channel = null;
        }
      };
      session = new MpSession({
        selfId: myId,
        transport: transport,
        onPeerJoin: function (peer) {
          ensureMesh(peer);
          if (started) toast(peer.nick + ' 님이 시부야에 왔어요');
        },
        onPeerLeave: function (peer) { removeMesh(peer.id); },
        onCount: function (n) { onlineCount = n; renderSettings(); }
      });
      channel.on('presence', { event: 'sync' }, function () {
        if (presenceCb) presenceCb({ type: 'sync', peers: flattenPresence(channel.presenceState()) });
      });
      channel.on('presence', { event: 'join' }, function (ev) {
        (ev.newPresences || []).forEach(function (meta) {
          if (presenceCb) presenceCb({ type: 'join', meta: meta });
        });
      });
      channel.on('presence', { event: 'leave' }, function (ev) {
        (ev.leftPresences || []).forEach(function (meta) {
          if (presenceCb && meta && meta.id) presenceCb({ type: 'leave', id: meta.id });
        });
      });
      channel.on('broadcast', { event: 'pos' }, function (msg) {
        if (broadcastCb) broadcastCb('pos', msg.payload);
      });
      // Stage 2 reserves 'chat'; receiving is a no-op for now.
      channel.on('broadcast', { event: 'chat' }, function (msg) {
        if (broadcastCb) broadcastCb('chat', msg.payload);
      });
      channel.subscribe(function (state) {
        if (state === 'SUBSCRIBED') {
          status = 'online';
          retryDelay = 2000;
          trackPresence();
          if (session) session.lastSent = null; // force an immediate pos packet
          renderSettings();
        } else if (state === 'CHANNEL_ERROR' || state === 'TIMED_OUT' || state === 'CLOSED') {
          if (settings.enabled && status !== 'off') scheduleRetry();
        }
      });
    }).catch(function () {
      scheduleRetry();
    });
  }
  function scheduleRetry() {
    status = 'offline';
    renderSettings();
    if (session) { var s = session; session = null; s.close(); }
    if (retryTimer) return;
    retryTimer = setTimeout(function () {
      retryTimer = 0;
      retryDelay = Math.min(30000, retryDelay * 2);
      if (settings.enabled && started) connect();
    }, retryDelay);
  }
  function disconnect(nextStatus) {
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
    if (session) { var s = session; session = null; s.close(); }
    onlineCount = 1;
    status = nextStatus || 'idle';
    renderSettings();
  }

  // ---- Frame loop: send local pos, render remotes ----
  var lastFrameAt = 0;
  var localSpeed = 0;
  var prevLocal = null;
  function localSnapshot() {
    var game = window.KotobaGame;
    if (!game || !game.getState) return null;
    var st = game.getState();
    if (!st || !st.player) return null;
    return {
      mode: st.mode,
      player: st.player,
      zone: mpZoneOf(st.mode, st.activeShop && st.activeShop.id, st.dungeonFloor)
    };
  }
  function frame(nowMs) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameAt) / 1000 || 0.016));
    lastFrameAt = nowMs;
    var snap = localSnapshot();
    if (!snap) return;
    if (!started && snap.mode !== 'title') {
      started = true;
      if (configured && settings.enabled) connect();
      renderSettings();
    }
    var p = snap.player;
    if (prevLocal) {
      var inst = Math.hypot(p.x - prevLocal.x, p.z - prevLocal.z) / dt;
      localSpeed += (Math.min(inst, 30) - localSpeed) * Math.min(1, dt * 6);
    }
    prevLocal = { x: p.x, z: p.z };
    if (snap.zone !== lastZone) {
      lastZone = snap.zone;
      if (status === 'online') trackPresence();
    }
    if (session && status === 'online' && started) {
      session.maybeSendPos(nowMs, p, snap.zone, localSpeed);
    }
    var peers = [];
    if (session) session.peers.forEach(function (peer) { peers.push(peer); });
    debugPeers.forEach(function (peer) { peers.push(peer); });
    for (var i = 0; i < peers.length; i++) {
      var peer = peers[i];
      if (peer.debugOrbit) {
        var t = nowMs / 1000 * peer.debugOrbit.speed + peer.debugOrbit.phase;
        peer.track.push({
          id: peer.id,
          x: p.x + Math.cos(t) * peer.debugOrbit.radius,
          y: 0,
          z: p.z + Math.sin(t) * peer.debugOrbit.radius,
          yaw: Math.atan2(-Math.sin(t), Math.cos(t)) + Math.PI / 2,
          spd: peer.debugOrbit.radius * peer.debugOrbit.speed,
          zone: snap.zone
        }, nowMs);
      }
      peer.track.update(dt, nowMs);
      var m = ensureMesh(peer);
      if (!m) continue;
      var visible = peer.track.hasPos && peer.track.zone === snap.zone && snap.mode !== 'title';
      m.hero.root.visible = visible;
      if (!visible) continue;
      var bob = Math.abs(Math.sin(peer.track.walkPhase)) * 0.06 * (peer.track.animAmp / 0.65);
      m.hero.root.position.set(peer.track.x, peer.track.y + bob, peer.track.z);
      m.hero.root.rotation.y = peer.track.yaw;
      if (peer.track.y > 0.05) {
        m.hero.leftLeg.rotation.x = 0.48;
        m.hero.rightLeg.rotation.x = -0.38;
      } else {
        m.hero.leftLeg.rotation.x = Math.sin(peer.track.walkPhase) * peer.track.animAmp;
        m.hero.rightLeg.rotation.x = -Math.sin(peer.track.walkPhase) * peer.track.animAmp;
      }
      if (m.hero.scarfSegs) {
        m.hero.scarfSegs.forEach(function (seg, idx) {
          seg.rotation.y = Math.sin(nowMs / 1000 * 7 - idx * 0.9) * 0.25;
        });
      }
    }
  }

  function init() {
    buildUi();
    saveSettings(); // persist generated nickname
    requestAnimationFrame(frame);
    window.addEventListener('offline', function () {
      if (status === 'online') scheduleRetry();
    });
    window.addEventListener('online', function () {
      if (configured && settings.enabled && started && !session) connect();
    });
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.KotobaMultiplayer = {
    core: MpCore,
    getStatus: function () { return status; },
    isConfigured: function () { return configured; },
    getOnlineCount: function () { return onlineCount; },
    getNickname: function () { return settings.nick; },
    getPeers: function () {
      var out = [];
      if (session) session.peers.forEach(function (peer) {
        out.push({
          nick: peer.nick, zone: peer.track.zone, hasPos: peer.track.hasPos,
          x: +peer.track.x.toFixed(2), z: +peer.track.z.toFixed(2)
        });
      });
      return out;
    },
    // QA/capture only: inject orbiting fake peers without a server.
    _debugInject: function (list) {
      (list || []).forEach(function (item, idx) {
        var id = 'debug-' + idx;
        var peer = {
          id: id,
          nick: mpSanitizeNickname(item.nick || ('테스트' + (idx + 1))),
          color: typeof item.color === 'number' ? item.color : mpColorForId(id),
          track: new MpRemoteTrack(),
          debugOrbit: {
            radius: item.radius || 4 + idx * 1.5,
            speed: item.speed || 0.35,
            phase: item.phase || idx * 2.1
          }
        };
        debugPeers.set(id, peer);
        ensureMesh(peer);
      });
      onlineCount = 1 + debugPeers.size + (session ? session.peers.size : 0);
      if (pill) {
        pill.classList.remove('hidden');
        pill.textContent = '👥 ' + onlineCount + '명 접속 중';
      }
      return debugPeers.size;
    },
    _debugClear: function () {
      debugPeers.forEach(function (peer) { removeMesh(peer.id); });
      debugPeers.clear();
      renderSettings();
    }
  };
})();
