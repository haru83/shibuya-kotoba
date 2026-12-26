// Cycle 721: per-scope chat draft autosave -- a half-typed line
// died on reload, and switching near/all kept the same text in
// the box, so a nearby-only line could go to everyone.
// Cycle 200: chat scroll pin — reading history is never yanked to
// the bottom by an incoming message; a jump pill counts held lines.
// Cycle 196: block hides the player entirely — avatar, join toast,
// online count, chat history and bubbles, not just incoming chat.
// Cycle 193: background-return resync (visibility/pageshow) + peer
// position freshness + track clock unification (performance clock).
// Cycle 185: multiplayer stage 1 — presence (Supabase Realtime).
// Cycle 189: security hardening — peer cap, presence-gated pos/chat,
// presence nickname for chat, profanity normalization (zero-width /
// fullwidth / repeated chars), bidi-safe nicknames, join-toast throttle.
// Cycle 186: multiplayer stage 2 — chat (nearby bubbles + global
// panel) over the same broadcast channel. Chat is ephemeral
// (broadcast only, never stored server-side) with profanity
// filtering, send/receive rate limits, local block + report.
//
// Same-map players appear as avatars with nickname labels; position,
// facing and walk state sync over a Realtime broadcast channel while
// presence tracks who is online. Combat, economy and FSRS stay
// local (roadmap).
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
  // Cycle 255: clamp to at most `max` code points (the server caps
  // count code points) without splitting a grapheme cluster: a
  // UTF-16 slice(0, 12) cut an emoji in half and left a lone
  // surrogate in nicknames, and a code-point cut still split flags,
  // skin tones and combining marks. Intl.Segmenter where available;
  // the code-point fallback at least never emits a lone surrogate.
  function mpClampGraphemes(s, max) {
    var str = String(s == null ? '' : s);
    if (!(max > 0)) return '';
    var cps = Array.from(str);
    if (cps.length <= max) return str;
    if (typeof Intl !== 'undefined' && Intl.Segmenter) {
      var seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      var out = '', used = 0;
      for (var part of seg.segment(str)) {
        var n = Array.from(part.segment).length;
        if (used + n > max) break;
        out += part.segment; used += n;
      }
      return out;
    }
    return cps.slice(0, max).join('');
  }

  // Cycle 256: the HTML maxLength attribute counts UTF-16 code
  // units, but every cap above counts code points, so
  // maxLength = cap silently halved the budget for astral text
  // (a 12-character nickname held only 6 emoji, 120-char chat
  // only 60). Two units per code point is the exact worst case;
  // the grapheme clamp on submit still enforces the real cap.
  function mpMaxLengthUnits(max) {
    return max > 0 ? Math.floor(max) * 2 : 0;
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
      .replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    s = mpClampGraphemes(s, 12).trim();
    return s || mpRandomNickname(rng);
  }
  // Zone groups share one coordinate space. City modes (world, boss,
  // dialogue, phone) see each other; interiors/outskirts/dungeon
  // floors only see players in the same place. Delegates to the Phase 0
  // zone table (KotobaZones) when loaded so future zones (e.g. city:harajuku)
  // work without editing multiplayer.js.
  function mpZoneOf(mode, shopId, dungeonFloor, dungeonId) {
    if (typeof window !== 'undefined' && window.KotobaZones && window.KotobaZones.mpZoneFor) {
      var z = window.KotobaZones.mpZoneFor(mode, { shopId: shopId, dungeonFloor: dungeonFloor, dungeonId: dungeonId });
      if (z) return z;
    }
    if (mode === 'interior') return 'shop:' + (shopId || '?');
    if (mode === 'outskirts') return 'outskirts';
    if (mode === 'dungeon') {
      if (dungeonId && dungeonId !== 'shibuya') return 'dungeon:' + dungeonId;
      return 'dungeon:' + (dungeonFloor || 1);
    }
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
  // Cycle 246: remote-player yaw/speed/anim smoothing used
  // Math.min(1, dt*k), whose convergence depends on frame rate, so
  // other players turned and settled differently on 120Hz vs 30fps
  // screens. Exact conversion preserving the 60fps factor k/60.
  function mpRateDampFactor(ratePerSec, dtSec) {
    var rate = Number(ratePerSec);
    var dt = Number(dtSec);
    if (!isFinite(rate) || !isFinite(dt) || dt <= 0) return 0;
    if (rate <= 0) return 0;
    if (rate >= 60) return 1;
    return 1 - Math.pow(1 - rate / 60, dt * 60);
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
  // Cycle 193: a peer whose 1s position heartbeat stopped (their tab
  // backgrounded, or a leave event we missed while backgrounded)
  // must not stand frozen in the world forever.
  var MP_PEER_STALE_MS = 15000;
  MpRemoteTrack.prototype.isFresh = function (nowMs, staleMs) {
    if (!this.hasPos) return false;
    var limit = typeof staleMs === 'number' ? staleMs : MP_PEER_STALE_MS;
    return nowMs - this.lastPacketAt <= limit;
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
    this.yaw = mpLerpAngle(this.yaw, this.tyaw, mpRateDampFactor(12, dt));
    var moved = dt > 0 ? Math.hypot(this.x - px, this.z - pz) / dt : 0;
    this.speed += (moved - this.speed) * mpRateDampFactor(8, dt);
    if (this.speed > 0.15) {
      this.walkPhase += dt * (4 + this.speed * 1.6);
      this.animAmp += (mpClamp(this.speed / 6, 0.25, 0.85) - this.animAmp) * mpRateDampFactor(8, dt);
    } else {
      this.animAmp += (0 - this.animAmp) * mpRateDampFactor(8, dt);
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

  // Cycle 193: position packets are stamped on the performance clock
  // so they share the render loop's rAF timestamps. They used to be
  // stamped with Date.now() (epoch), which made track age always
  // negative: velocity extrapolation never ran for real peers and
  // freshness could not be judged at all.
  function mpNow() {
    return (typeof performance !== 'undefined' && performance.now)
      ? performance.now() : Date.now();
  }
  // Cycle 193: what to do when the tab returns from the background.
  // Short hides keep the socket: re-track presence, re-inject the
  // presence state (prunes peers who left while we were away) and
  // force an immediate position packet. Long hides (server heartbeat
  // / presence expiry window) and bfcache restores have a dead
  // socket even when status still says 'online', so rebuild the
  // session and let the fresh presence sync rebuild the peer table.
  var MP_RESYNC_RECONNECT_MS = 45000;
  function mpResyncAction(hiddenMs, state) {
    var st = state || {};
    if (!st.configured || !st.enabled || !st.started) return 'none';
    if (!st.hasSession) return 'connect';
    if (st.persisted) return 'reconnect';
    if (typeof hiddenMs === 'number' && hiddenMs >= MP_RESYNC_RECONNECT_MS) {
      return 'reconnect';
    }
    if (st.status === 'connecting') return 'none';
    if (st.status !== 'online') return 'reconnect';
    return 'retrack';
  }

  // ---- Chat (cycle 186) ----
  var MP_CHAT_MAX = 120;          // characters per message
  var MP_CHAT_NEAR_RADIUS = 30;   // metres for nearby chat
  var MP_CHAT_MIN_GAP_MS = 1200;  // send cooldown
  var MP_CHAT_BURST = 5;          // max sends per window
  var MP_CHAT_WINDOW_MS = 10000;
  var MP_CHAT_RECV_BURST = 6;     // max accepted per peer per window
  var MP_MAX_PEERS = 50;          // cycle 189: hard cap on tracked peers
  // Basic profanity list (ko/en/ja). Matched with separators allowed
  // between characters so "f.u.c.k" / "씨 발" style evasion is caught.
  var MP_PROFANITY = [
    '씨발', '시발', '씨팔', '씨이발', '시이발', 'ㅅㅂ', '병신', '개새끼', '새끼야', '좆', '지랄',
    '니미', '엠창', '썅', '보지', '자지', '섹스',
    'fuck', 'shit', 'bitch', 'asshole', 'bastard', 'dickhead',
    'pussy', 'nigger', 'faggot', 'whore', 'slut',
    '死ね', '殺すぞ', 'くそったれ', 'ちくしょう', 'まんこ', 'ちんこ'
  ];
  // Cycle 189: match on a normalized copy (zero-width/bidi stripped,
  // fullwidth folded to halfwidth, lowercased, repeated chars
  // collapsed) while replacing the corresponding span of the
  // original, so zero-width / fullwidth / repeated-char evasions
  // are caught without mangling legitimate text elsewhere.
  function mpNormalizeForFilter(text) {
    var chars = [], starts = [], ends = [];
    for (var i = 0; i < text.length; i++) {
      var code = text.charCodeAt(i);
      if ((code >= 0x200b && code <= 0x200f) || (code >= 0x202a && code <= 0x202e) ||
          code === 0x2060 || (code >= 0x2066 && code <= 0x2069) || code === 0xfeff) continue;
      var ch = text[i];
      if (code >= 0xff01 && code <= 0xff5e) ch = String.fromCharCode(code - 0xfee0);
      else if (code === 0x3000) ch = ' ';
      ch = ch.toLowerCase();
      if (chars.length && chars[chars.length - 1] === ch) {
        ends[ends.length - 1] = i + 1; // collapse repeats, extend span
        continue;
      }
      chars.push(ch); starts.push(i); ends.push(i + 1);
    }
    return { norm: chars.join(''), starts: starts, ends: ends };
  }
  function mpCollapseWord(w) {
    var out = '';
    for (var i = 0; i < w.length; i++) {
      if (!out || out[out.length - 1] !== w[i]) out += w[i];
    }
    return out;
  }
  var MP_PROFANITY_RES = MP_PROFANITY.map(function (w) {
    var esc = mpCollapseWord(w.toLowerCase()).split('').map(function (ch) {
      return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    }).join('[\\s.\\-_~*]*');
    return new RegExp(esc, 'g');
  });
  function mpFilterProfanity(text) {
    var out = String(text == null ? '' : text);
    for (var i = 0; i < MP_PROFANITY_RES.length; i++) {
      var n = mpNormalizeForFilter(out);
      var re = MP_PROFANITY_RES[i];
      re.lastIndex = 0;
      var rebuilt = '', last = 0, m, hit = false;
      while ((m = re.exec(n.norm)) !== null) {
        if (!m[0].length) { re.lastIndex++; continue; }
        hit = true;
        rebuilt += out.slice(last, n.starts[m.index]) + '***';
        last = n.ends[m.index + m[0].length - 1];
      }
      if (hit) out = rebuilt + out.slice(last);
    }
    return out;
  }
  // Strip control chars, collapse whitespace, cap length (code points).
  function mpSanitizeChat(raw) {
    var s = String(raw == null ? '' : raw)
      .replace(/[\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/g, '')
      .replace(/[\u0000-\u001f\u007f]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    return mpClampGraphemes(s, MP_CHAT_MAX).trim();
  }
  function mpCleanChat(raw) { return mpFilterProfanity(mpSanitizeChat(raw)); }
  var MP_QUICK_CHAT = [
    { jp: 'こんにちは', ko: '안녕하세요' },
    { jp: 'ありがとう', ko: '감사합니다' },
    { jp: 'すみません', ko: '죄송합니다' },
    { jp: 'がんばって', ko: '힘내세요' },
    { jp: 'すごい！', ko: '대단해요' },
    { jp: 'またね', ko: '또 봐요' }
  ];
  function mpEncodeChat(selfId, nick, text, scope, zone, p, mid, ts) {
    return {
      id: selfId, nick: nick, text: text,
      scope: scope === 'all' ? 'all' : 'near',
      zone: zone || 'city',
      x: mpRound2(p && p.x || 0), z: mpRound2(p && p.z || 0),
      mid: mid, ts: ts
    };
  }
  // Remote chat is untrusted: validate, sanitize and re-filter here
  // even though the sender already filtered (a modified client must
  // not be able to push raw text into other players' DOM).
  function mpDecodeChat(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var id = typeof raw.id === 'string' ? raw.id.slice(0, 64) : '';
    if (!id) return null;
    if (typeof raw.text !== 'string') return null;
    var text = mpCleanChat(raw.text);
    if (!text) return null;
    var zone = typeof raw.zone === 'string' && /^[a-z]+(:[A-Za-z0-9_-]+)?$/.test(raw.zone)
      ? raw.zone : 'city';
    var x = typeof raw.x === 'number' && Number.isFinite(raw.x) ? mpClamp(raw.x, -400, 400) : 0;
    var z = typeof raw.z === 'number' && Number.isFinite(raw.z) ? mpClamp(raw.z, -400, 400) : 0;
    return {
      id: id,
      nick: mpSanitizeNickname(raw.nick),
      text: text,
      scope: raw.scope === 'all' ? 'all' : 'near',
      zone: zone, x: x, z: z,
      mid: typeof raw.mid === 'string' ? raw.mid.slice(0, 80) : '',
      ts: typeof raw.ts === 'number' && Number.isFinite(raw.ts) ? raw.ts : 0
    };
  }
  function mpIsNearbyChat(msg, selfPos, selfZone, radius) {
    if (!msg) return false;
    if (msg.scope === 'all') return true;
    if (!selfPos || msg.zone !== selfZone) return false;
    var r = typeof radius === 'number' ? radius : MP_CHAT_NEAR_RADIUS;
    return Math.hypot(msg.x - selfPos.x, msg.z - selfPos.z) <= r;
  }
  // Sliding-window rate limiter (send side + per-peer receive side).
  function MpRateLimiter(limit, windowMs, minGapMs) {
    this.limit = limit; this.windowMs = windowMs;
    this.minGapMs = minGapMs || 0; this.stamps = [];
  }
  MpRateLimiter.prototype.allow = function (nowMs) {
    var cutoff = nowMs - this.windowMs;
    while (this.stamps.length && this.stamps[0] <= cutoff) this.stamps.shift();
    if (this.stamps.length >= this.limit) return false;
    if (this.minGapMs && this.stamps.length &&
        nowMs - this.stamps[this.stamps.length - 1] < this.minGapMs) return false;
    this.stamps.push(nowMs);
    return true;
  };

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
    this.onChat = opts.onChat || function () {};
    this.selfNick = opts.selfNick || '';
    this.blocked = new Set(opts.blocked || []);
    this.chatLimiter = new MpRateLimiter(MP_CHAT_BURST, MP_CHAT_WINDOW_MS, MP_CHAT_MIN_GAP_MS);
    this.recvLimiters = new Map();
    this.seenMids = [];
    this.chatSeq = 0;
    this.peers = new Map();
    this.lastSent = null;
    this.closed = false;
    var self = this;
    this.transport.onPresence(function (ev) { self.handlePresence(ev); });
    this.transport.onBroadcast(function (event, payload) {
      if (event === 'pos') self.handlePos(payload, mpNow());
      else if (event === 'chat') self.handleChat(payload, Date.now());
    });
  }
  MpSession.prototype.upsertPeer = function (meta) {
    if (!meta || !meta.id || meta.id === this.selfId) return null;
    var peer = this.peers.get(meta.id);
    var isNew = !peer;
    if (isNew && this.peers.size >= MP_MAX_PEERS) return null;
    if (isNew) {
      peer = { id: meta.id, track: new MpRemoteTrack() };
      this.peers.set(meta.id, peer);
    }
    // Cycle 196: a blocked peer stays presence-confirmed (so chat
    // gating and unblock restore keep working) but is flagged so
    // every display path can hide them.
    peer.blocked = this.blocked.has(meta.id);
    peer.nick = mpSanitizeNickname(meta.nick);
    // Cycle 190: equipped avatar gear ids (validated, max 1/slot).
    peer.gear = (typeof window !== 'undefined' && window.KotobaAvatarGear)
      ? window.KotobaAvatarGear.decodeEquipped(meta.gear) : {};
    peer.color = typeof meta.color === 'number' ? meta.color : mpColorForId(meta.id);
    if (meta.zone) peer.track.zone = meta.zone;
    if (isNew && !peer.blocked) this.onPeerJoin(peer); // no mesh/toast for blocked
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
    this.onCount(this.visibleCount());
  };
  // Cycle 196: the HUD count must match who is actually visible;
  // counting blocked players reads as ghosts on an empty map.
  MpSession.prototype.visibleCount = function () {
    var n = 1;
    this.peers.forEach(function (peer) { if (!peer.blocked) n += 1; });
    return n;
  };
  MpSession.prototype.removePeer = function (id) {
    var peer = this.peers.get(id);
    if (!peer) return;
    this.peers.delete(id);
    this.recvLimiters.delete(id);
    this.onPeerLeave(peer);
  };
  MpSession.prototype.handlePos = function (raw, nowMs) {
    if (this.closed) return;
    var pos = mpDecodePos(raw);
    if (!pos || pos.id === this.selfId) return;
    // Cycle 189: only presence-confirmed peers may move an avatar;
    // a bare broadcast id must not spawn meshes (resource
    // exhaustion / impersonation).
    var peer = this.peers.get(pos.id);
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

  MpSession.prototype.setBlocked = function (ids) {
    this.blocked = new Set(ids || []);
    var self = this;
    this.peers.forEach(function (peer) {
      peer.blocked = self.blocked.has(peer.id);
    });
    this.onCount(this.visibleCount());
  };
  // Send a chat message. Returns {ok:true,msg} or {ok:false,reason}
  // with reason 'closed' | 'empty' | 'rate'.
  MpSession.prototype.sendChat = function (rawText, scope, pos, zone, nowMs) {
    if (this.closed) return { ok: false, reason: 'closed' };
    var text = mpCleanChat(rawText);
    if (!text) return { ok: false, reason: 'empty' };
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    if (!this.chatLimiter.allow(now)) return { ok: false, reason: 'rate' };
    this.chatSeq += 1;
    var msg = mpEncodeChat(this.selfId, this.selfNick, text, scope, zone, pos,
      this.selfId + '-' + now.toString(36) + '-' + this.chatSeq, now);
    this.transport.sendBroadcast('chat', msg);
    return { ok: true, msg: msg };
  };
  // Accept a remote chat packet: decode/re-filter, drop self,
  // blocked senders, duplicates and per-peer floods. Nearby scope
  // is resolved against our last known position/zone; the message
  // is delivered with msg.nearby set (global chat is always true).
  MpSession.prototype.handleChat = function (raw, nowMs, selfPos, selfZone) {
    if (this.closed) return null;
    var msg = mpDecodeChat(raw);
    if (!msg || msg.id === this.selfId) return null;
    if (this.blocked.has(msg.id)) return null;
    // Cycle 189: chat only from presence-confirmed peers, and the
    // displayed nickname comes from presence, not the payload.
    var sender = this.peers.get(msg.id);
    if (!sender) return null;
    msg.nick = sender.nick;
    if (msg.mid) {
      if (this.seenMids.indexOf(msg.mid) !== -1) return null;
      this.seenMids.push(msg.mid);
      if (this.seenMids.length > 100) this.seenMids.shift();
    }
    var now = typeof nowMs === 'number' ? nowMs : Date.now();
    // Prune expired limiter entries so the map cannot grow unbounded.
    if (this.recvLimiters.size > MP_MAX_PEERS) {
      var cutoff = now - MP_CHAT_WINDOW_MS;
      var self2 = this;
      Array.from(this.recvLimiters.keys()).forEach(function (k) {
        var l = self2.recvLimiters.get(k);
        if (!l.stamps.length || l.stamps[l.stamps.length - 1] <= cutoff) {
          self2.recvLimiters.delete(k);
        }
      });
    }
    var limiter = this.recvLimiters.get(msg.id);
    if (!limiter) {
      if (this.recvLimiters.size >= MP_MAX_PEERS * 2) return null;
      limiter = new MpRateLimiter(MP_CHAT_RECV_BURST, MP_CHAT_WINDOW_MS, 0);
      this.recvLimiters.set(msg.id, limiter);
    }
    if (!limiter.allow(now)) return null;
    var pos = selfPos || (this.lastSent ? { x: this.lastSent.x, z: this.lastSent.z } : null);
    var zone = selfZone || (this.lastSent ? this.lastSent.zone : 'city');
    msg.nearby = mpIsNearbyChat(msg, pos, zone);
    this.onChat(msg);
    return msg;
  };
  MpSession.prototype.close = function () {
    this.closed = true;
    var self = this;
    Array.from(this.peers.values()).forEach(function (peer) { self.onPeerLeave(peer); });
    this.peers.clear();
    if (this.transport.close) this.transport.close();
  };
  // Cycle 200: chat scroll pinning. A reader who scrolled up to
  // read history must not be yanked to the bottom by every incoming
  // line; only a reader already at (near) the bottom, or the sender
  // of their own message, follows new lines. Held lines are counted
  // for the jump pill. A hidden panel holds too, so reopening keeps
  // the reading place (the unread badge covers the closed state).
  var MP_CHAT_PIN_PX = 56;
  function mpChatIsPinned(scrollTop, scrollHeight, clientHeight) {
    if (!(scrollHeight > 0) || !(clientHeight > 0)) return true;
    return scrollHeight - scrollTop - clientHeight <= MP_CHAT_PIN_PX;
  }
  function mpChatScrollAction(opts) {
    var o = opts || {};
    if (o.mine) return 'bottom';
    if (!o.panelOpen) return 'hold';
    return o.pinned ? 'bottom' : 'hold';
  }
  // Cycle 636: reporting the same chat line twice (double-tap, or
  // tapping report on every duplicate line) pushed duplicate
  // entries into the 50-entry local report list, evicting real
  // reports. Dedupe by message id (mid), falling back to
  // sender+text+timestamp for legacy lines without one.
  function mpReportKey(msg) {
    if (!msg || typeof msg !== 'object') return '';
    if (typeof msg.mid === 'string' && msg.mid) return 'mid:' + msg.mid;
    return 'legacy:' + (msg.id || '') + '|' + (msg.text || '') +
      '|' + (msg.ts || 0);
  }
  function mpAddReport(reports, msg, atIso) {
    var list = Array.isArray(reports) ? reports.slice() : [];
    var key = mpReportKey(msg);
    if (!key) return { reports: list, added: false };
    for (var i = 0; i < list.length; i++) {
      if (list[i] && mpReportKey(list[i]) === key) {
        return { reports: list, added: false };
      }
    }
    list.push({
      id: msg.id, nick: msg.nick, text: msg.text, scope: msg.scope,
      mid: typeof msg.mid === 'string' ? msg.mid : '',
      ts: typeof msg.ts === 'number' ? msg.ts : 0,
      at: atIso
    });
    if (list.length > 50) list = list.slice(-50);
    return { reports: list, added: true };
  }
  // Cycle 721: per-scope chat drafts. The input was memory-only:
  // a reload/crash ate a half-typed line, and switching the
  // near/all scope kept the same text in the box, so a line meant
  // for nearby players could be sent to everyone (or the reverse)
  // with one tap. Each scope keeps its own draft, autosaved
  // device-local like the diary/board/ema/custom-word drafts
  // (233/234/717/720) but with a 24h TTL -- chat is ephemeral, so
  // an unsent line must not linger on the device for a week.
  // Sending clears only that scope's draft; a quick-chat chip
  // never touches the typed draft.
  var MP_CHAT_DRAFT_TTL_MS = 24 * 60 * 60 * 1000;
  function mpChatDraftField(value) {
    return typeof value === 'string'
      ? value.slice(0, mpMaxLengthUnits(MP_CHAT_MAX)) : '';
  }
  function mpChatDraftRecord(drafts, nowMs) {
    if (!isFinite(nowMs)) return null;
    var d = drafts && typeof drafts === 'object' ? drafts : {};
    var rec = { near: mpChatDraftField(d.near),
      all: mpChatDraftField(d.all), at: nowMs };
    if (!rec.near.trim() && !rec.all.trim()) return null;
    return rec;
  }
  function mpChatDraftDecision(raw, nowMs) {
    if (!raw) return { action: 'none', drafts: { near: '', all: '' } };
    var rec = null;
    try { rec = JSON.parse(raw); } catch (e) {
      return { action: 'discard', drafts: { near: '', all: '' } };
    }
    if (!rec || typeof rec !== 'object' || !isFinite(rec.at)
        || !isFinite(nowMs)
        || nowMs - rec.at > MP_CHAT_DRAFT_TTL_MS
        || rec.at - nowMs > MP_CHAT_DRAFT_TTL_MS) {
      return { action: 'discard', drafts: { near: '', all: '' } };
    }
    var clean = mpChatDraftRecord(rec, rec.at);
    if (!clean) return { action: 'discard', drafts: { near: '', all: '' } };
    return { action: 'restore',
      drafts: { near: clean.near, all: clean.all } };
  }
  var MpCore = {
    PALETTE: MP_PALETTE, hash: mpHash, colorForId: mpColorForId,
    randomNickname: mpRandomNickname, sanitizeNickname: mpSanitizeNickname,
    zoneOf: mpZoneOf, encodePos: mpEncodePos, decodePos: mpDecodePos,
    lerpAngle: mpLerpAngle, rateDampFactor: mpRateDampFactor, RemoteTrack: MpRemoteTrack,
    shouldSend: mpShouldSend, Session: MpSession,
    CHAT_MAX: MP_CHAT_MAX, CHAT_NEAR_RADIUS: MP_CHAT_NEAR_RADIUS,
    QUICK_CHAT: MP_QUICK_CHAT,
    sanitizeChat: mpSanitizeChat, filterProfanity: mpFilterProfanity,
    clampGraphemes: mpClampGraphemes, maxLengthUnits: mpMaxLengthUnits,
    cleanChat: mpCleanChat, encodeChat: mpEncodeChat,
    decodeChat: mpDecodeChat, isNearbyChat: mpIsNearbyChat,
    RateLimiter: MpRateLimiter, MAX_PEERS: MP_MAX_PEERS,
    normalizeForFilter: mpNormalizeForFilter,
    PEER_STALE_MS: MP_PEER_STALE_MS,
    RESYNC_RECONNECT_MS: MP_RESYNC_RECONNECT_MS,
    now: mpNow, resyncAction: mpResyncAction,
    CHAT_PIN_PX: MP_CHAT_PIN_PX, chatIsPinned: mpChatIsPinned,
    chatScrollAction: mpChatScrollAction,
    reportKey: mpReportKey, addReport: mpAddReport,
    CHAT_DRAFT_TTL_MS: MP_CHAT_DRAFT_TTL_MS,
    chatDraftRecord: mpChatDraftRecord,
    chatDraftDecision: mpChatDraftDecision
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
  var BLOCKED_KEY = 'kotoba_mp_blocked_v1';
  var REPORTS_KEY = 'kotoba_mp_reports_v1';
  var CHAT_DRAFT_KEY = 'kotoba_chat_draft_v1'; // cycle 721 per-scope drafts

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
  var hiddenAt = 0; // cycle 193: when the tab went to background
  var resyncPresence = null; // cycle 193: set by connect(), replays presenceState
  var started = false; // becomes true once the player leaves the title
  var lastZone = 'city';
  var onlineCount = 1;
  var meshes = new Map(); // peer id -> {hero, label, ring}
  var debugPeers = new Map(); // capture/QA injection, never networked
  // Chat state (cycle 186). Blocked list + reports live only on this
  // device; chat itself is broadcast-only and never stored server-side.
  function loadJsonList(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || '[]');
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  var blockedList = loadJsonList(BLOCKED_KEY).filter(function (b) {
    return b && typeof b.id === 'string';
  }).map(function (b) { return { id: b.id.slice(0, 64), nick: mpSanitizeNickname(b.nick) }; });
  function saveBlocked() {
    try { localStorage.setItem(BLOCKED_KEY, JSON.stringify(blockedList)); } catch (e) { /* private mode */ }
    if (session) session.setBlocked(blockedList.map(function (b) { return b.id; }));
  }
  function isBlocked(id) {
    return blockedList.some(function (b) { return b.id === id; });
  }
  var blockArm = { id: '', at: 0, btn: null }; // cycle 699: two-tap block
  var reportArm = { key: '', at: 0, btn: null }; // cycle 700: two-tap report
  // Cycle 196: HUD count = visible players only (session peers
  // minus blocked, plus unblocked QA debug peers).
  function refreshOnlineCount() {
    onlineCount = session ? session.visibleCount() : 1;
    debugPeers.forEach(function (peer) {
      if (!isBlocked(peer.id)) onlineCount += 1;
    });
  }
  var chatScope = 'near';
  var lastJoinToastAt = 0; // cycle 189 join-toast throttle
  var chatUnread = 0;
  var ownBubble = null; // {sprite, until}

  // ---- DOM: HUD pill + settings section ----
  var pill = null, statusEl = null, toggleBtn = null, nickInput = null;
  var blockedEl = null;
  var chatBtn = null, chatBadge = null, chatPanel = null, chatLog = null;
  var chatJumpBtn = null; // cycle 200: held-lines jump pill
  var chatPinned = true; // reader is at/near the bottom
  var chatPendingNew = 0; // lines held below while reading history
  var chatInput = null, chatScopeBtns = {};
  // Cycle 721: restore per-scope drafts (24h TTL, device-local,
  // excluded from the save export like the other compose drafts).
  function loadChatDrafts() {
    var raw = null;
    try { raw = localStorage.getItem(CHAT_DRAFT_KEY); } catch (e) {}
    var decision = mpChatDraftDecision(raw, Date.now());
    if (decision.action === 'discard') {
      try { localStorage.removeItem(CHAT_DRAFT_KEY); } catch (e) {}
    }
    return decision.drafts;
  }
  var chatDrafts = loadChatDrafts();
  function saveChatDrafts() {
    try {
      var rec = mpChatDraftRecord(chatDrafts, Date.now());
      if (rec) localStorage.setItem(CHAT_DRAFT_KEY, JSON.stringify(rec));
      else localStorage.removeItem(CHAT_DRAFT_KEY);
    } catch (e) { /* private mode / quota: draft is best-effort */ }
  }
  function syncChatDraftFromInput() {
    if (!chatInput) return;
    chatDrafts[chatScope] = chatInput.value;
    saveChatDrafts(); // cycle 721: autosave on every edit
  }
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
      nickInput.maxLength = mpMaxLengthUnits(12);
      nickInput.value = settings.nick;
      nickInput.setAttribute('aria-label', '닉네임');
      // Cycle 258: a nickname is an identity, not prose — autocapitalize
      // rewrites its first letter, autocorrect swaps romaji for dictionary
      // words, and autocomplete offers contact names over the keyboard.
      nickInput.setAttribute('autocomplete', 'off');
      nickInput.setAttribute('autocorrect', 'off');
      nickInput.setAttribute('autocapitalize', 'none');
      nickInput.setAttribute('spellcheck', 'false');
      nickInput.placeholder = '닉네임';
      var saveBtn = el('button', 'controls-toggle mp-nick-save', '닉네임 저장');
      saveBtn.type = 'button';
      saveBtn.addEventListener('click', function () {
        settings.nick = mpSanitizeNickname(nickInput.value);
        nickInput.value = settings.nick;
        saveSettings();
        if (session) session.selfNick = settings.nick;
        if (channel && status === 'online') trackPresence();
        toast('닉네임을 ' + settings.nick + '(으)로 바꿨어요');
      });
      row.appendChild(nickInput);
      row.appendChild(saveBtn);
      section.appendChild(row);
      statusEl = el('div', 'controls-hint mp-status');
      statusEl.id = 'mp-status';
      section.appendChild(statusEl);
      blockedEl = el('div', 'mp-blocked-list');
      blockedEl.id = 'mp-blocked-list';
      section.appendChild(blockedEl);
      var reset = document.getElementById('btn-controls-reset');
      if (reset) panel.insertBefore(section, reset);
      else panel.appendChild(section);
    }
    buildChatUi();
    renderSettings();
  }

  function buildChatUi() {
    var utility = document.querySelector('.hud-right-top .utility-row');
    if (utility && !chatBtn) {
      chatBtn = el('button', 'util-btn mp-chat-btn hidden');
      chatBtn.type = 'button';
      chatBtn.id = 'btn-mp-chat';
      chatBtn.title = '채팅 열기';
      chatBtn.setAttribute('aria-label', '채팅 열기');
      chatBtn.textContent = '💬';
      chatBadge = el('span', 'mp-chat-badge hidden', '0');
      chatBtn.appendChild(chatBadge);
      chatBtn.addEventListener('click', function () {
        var open = chatPanel && !chatPanel.classList.contains('hidden');
        setChatOpen(!open);
      });
      utility.appendChild(chatBtn);
    }
    var hud = document.getElementById('hud-layer');
    if (hud && !chatPanel) {
      chatPanel = el('div', 'mp-chat-panel hidden');
      chatPanel.id = 'mp-chat-panel';
      chatPanel.setAttribute('role', 'dialog');
      chatPanel.setAttribute('aria-modal', 'true'); // cycle 259: background inert
      chatPanel.setAttribute('aria-label', '채팅');
      var head = el('div', 'mp-chat-head');
      head.appendChild(el('span', 'mp-chat-title', '채팅'));
      ['near', 'all'].forEach(function (scope) {
        var b = el('button', 'mp-chat-scope', scope === 'near' ? '근처' : '전체');
        b.type = 'button';
        b.dataset.scope = scope;
        b.addEventListener('click', function () { setChatScope(scope); });
        chatScopeBtns[scope] = b;
        head.appendChild(b);
      });
      var closeBtn = el('button', 'mp-chat-close', '✕');
      closeBtn.type = 'button';
      closeBtn.setAttribute('aria-label', '채팅 닫기');
      closeBtn.addEventListener('click', function () { setChatOpen(false); });
      head.appendChild(closeBtn);
      chatPanel.appendChild(head);
      chatLog = el('div', 'mp-chat-log');
      chatLog.id = 'mp-chat-log';
      chatLog.setAttribute('role', 'log');
      chatLog.setAttribute('aria-live', 'polite');
      chatLog.addEventListener('scroll', function () {
        chatPinned = mpChatIsPinned(chatLog.scrollTop,
          chatLog.scrollHeight, chatLog.clientHeight);
        if (chatPinned && chatPendingNew) clearChatPending();
      });
      // Cycle 200: the jump pill overlays the log (absolute in a
      // relative wrapper) so its appearance never shifts the line
      // being read.
      var logWrap = el('div', 'mp-chat-logwrap');
      logWrap.appendChild(chatLog);
      chatJumpBtn = el('button', 'mp-chat-jump hidden', '');
      chatJumpBtn.type = 'button';
      chatJumpBtn.id = 'btn-mp-chat-jump';
      chatJumpBtn.addEventListener('click', function () {
        chatPinned = true;
        clearChatPending();
        if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;
      });
      logWrap.appendChild(chatJumpBtn);
      chatPanel.appendChild(logWrap);
      var quick = el('div', 'mp-chat-quick');
      MP_QUICK_CHAT.forEach(function (q) {
        var chip = el('button', 'mp-chat-chip');
        chip.type = 'button';
        chip.title = q.ko;
        var jp = el('span', 'mp-chat-chip-jp', q.jp);
        var ko = el('span', 'mp-chat-chip-ko', q.ko);
        chip.appendChild(jp);
        chip.appendChild(ko);
        chip.addEventListener('click', function () { sendChatUi(q.jp); });
        quick.appendChild(chip);
      });
      chatPanel.appendChild(quick);
      var row = el('div', 'mp-chat-row');
      chatInput = document.createElement('input');
      chatInput.type = 'text';
      chatInput.id = 'mp-chat-input';
      chatInput.maxLength = mpMaxLengthUnits(MP_CHAT_MAX);
      chatInput.placeholder = '메시지를 입력하세요';
      chatInput.setAttribute('aria-label', '채팅 메시지');
      chatInput.setAttribute('enterkeyhint', 'send');
      chatInput.setAttribute('autocomplete', 'off');
      chatInput.value = chatDrafts[chatScope] || ''; // cycle 721: restored draft
      chatInput.addEventListener('input', syncChatDraftFromInput);
      chatInput.addEventListener('compositionend', syncChatDraftFromInput);
      chatInput.addEventListener('keydown', function (e) {
        e.stopPropagation();
        if (window.KotobaImeEnterDecision && window.KotobaImeEnterDecision(e) === 'submit') {
          e.preventDefault();
          sendChatUi(chatInput.value);
        }
      });
      var sendBtn = el('button', 'mp-chat-send', '보내기');
      sendBtn.type = 'button';
      sendBtn.id = 'btn-mp-chat-send';
      sendBtn.addEventListener('click', function () { sendChatUi(chatInput.value); });
      row.appendChild(chatInput);
      row.appendChild(sendBtn);
      chatPanel.appendChild(row);
      chatPanel.appendChild(el('div', 'mp-chat-policy',
        '채팅은 서버에 저장되지 않아요. 근처 채팅은 같은 장소의 가까운 플레이어에게만 보여요.'));
      hud.appendChild(chatPanel);
      setChatScope('near');
    }
  }
  function setChatScope(scope) {
    // Cycle 721: park the outgoing scope's text and restore the
    // incoming scope's own draft, so a nearby-only line can never
    // ride along into the all-scope box (or the reverse).
    if (chatInput) chatDrafts[chatScope] = chatInput.value;
    chatScope = scope === 'all' ? 'all' : 'near';
    if (chatInput) chatInput.value = chatDrafts[chatScope] || '';
    saveChatDrafts(); // cycle 721: scope switch keeps both drafts
    Object.keys(chatScopeBtns).forEach(function (key) {
      var b = chatScopeBtns[key];
      b.classList.toggle('active', key === chatScope);
      b.setAttribute('aria-pressed', String(key === chatScope));
    });
    if (chatInput) {
      chatInput.placeholder = chatScope === 'near'
        ? '근처 플레이어에게 말하기' : '모두에게 말하기';
    }
  }
  function setChatOpen(open) {
    if (!chatPanel) return;
    chatPanel.classList.toggle('hidden', !open);
    if (open) {
      chatUnread = 0;
      renderChatBadge();
      // Cycle 200: reopening keeps the reading place; only a
      // pinned reader lands on the newest line.
      if (chatLog && chatPinned) {
        chatLog.scrollTop = chatLog.scrollHeight;
        clearChatPending();
      }
      renderChatJump();
    }
  }
  function renderChatBadge() {
    if (!chatBadge) return;
    chatBadge.textContent = String(Math.min(99, chatUnread));
    chatBadge.classList.toggle('hidden', chatUnread <= 0);
  }
  function renderChatJump() {
    if (!chatJumpBtn) return;
    var show = chatPendingNew > 0 && chatPanel &&
      !chatPanel.classList.contains('hidden');
    chatJumpBtn.classList.toggle('hidden', !show);
    if (show) {
      chatJumpBtn.textContent = '새 메시지 ' + chatPendingNew + '개 ↓';
      chatJumpBtn.setAttribute('aria-label',
        '새 메시지 ' + chatPendingNew + '개로 이동');
    }
  }
  function clearChatPending() {
    chatPendingNew = 0;
    if (chatLog) {
      Array.from(chatLog.children).forEach(function (line) {
        delete line.dataset.pending;
      });
    }
    renderChatJump();
  }
  function appendChatLog(msg, mine) {
    if (!chatLog) return;
    var panelOpen = !!(chatPanel &&
      !chatPanel.classList.contains('hidden'));
    if (panelOpen) {
      chatPinned = mpChatIsPinned(chatLog.scrollTop,
        chatLog.scrollHeight, chatLog.clientHeight);
    }
    var action = mpChatScrollAction(
      { mine: !!mine, pinned: chatPinned, panelOpen: panelOpen });
    var line = el('div', 'mp-chat-line' + (mine ? ' mine' : ''));
    line.dataset.peerId = msg.id; // cycle 196: purge on block
    var dot = el('span', 'mp-chat-dot');
    dot.style.background = '#' + mpColorForId(msg.id).toString(16).padStart(6, '0');
    line.appendChild(dot);
    line.appendChild(el('span', 'mp-chat-nick', mine ? settings.nick : msg.nick));
    if (msg.scope === 'all') line.appendChild(el('span', 'mp-chat-tag', '전체'));
    // textContent only: remote text can never become markup.
    line.appendChild(el('span', 'mp-chat-text', msg.text));
    if (!mine) {
      var blockBtn = el('button', 'mp-chat-act', '차단');
      blockBtn.type = 'button';
      // Cycle 699: the block button sits on every chat line and one
      // tap hid the avatar and purged that peer's lines for good
      // (unblock restores the player, not the purged history), so a
      // scroll mis-tap cost the conversation. Arm first (정말 차단,
      // 600ms dwell, 6s expiry), like cycles 686-698. The arm is
      // keyed by peer so any of their lines can confirm.
      blockBtn.addEventListener('click', function () {
        var now = performance.now();
        if (blockArm.id !== msg.id || now - blockArm.at > 6000) {
          if (blockArm.btn) blockArm.btn.textContent = '차단';
          blockArm = { id: msg.id, at: now, btn: blockBtn };
          blockBtn.textContent = '정말 차단';
          setTimeout(function () {
            if (blockArm.btn === blockBtn
              && performance.now() - blockArm.at > 6000) {
              blockArm = { id: '', at: 0, btn: null };
              blockBtn.textContent = '차단';
            }
          }, 6100);
          return;
        }
        if (now - blockArm.at < 600) return; // cycle 699 dwell
        blockArm = { id: '', at: 0, btn: null };
        blockPeer(msg.id, msg.nick);
      });
      var reportBtn = el('button', 'mp-chat-act', '신고');
      reportBtn.type = 'button';
      // Cycle 700: the report button sits beside block on every
      // chat line and one tap permanently recorded a report on
      // this device (no undo, and the entry evicts older reports
      // from the 50-entry list), so a scroll mis-tap filed a
      // report the player never meant. Arm first (정말 신고,
      // 600ms dwell, 6s expiry), like cycles 686-699. The arm is
      // keyed by the report key so the same line confirms.
      reportBtn.addEventListener('click', function () {
        if (reportBtn.disabled) return;
        var now = performance.now();
        var key = mpReportKey(msg);
        if (reportArm.key !== key || now - reportArm.at > 6000) {
          if (reportArm.btn && !reportArm.btn.disabled) {
            reportArm.btn.textContent = '신고';
          }
          reportArm = { key: key, at: now, btn: reportBtn };
          reportBtn.textContent = '정말 신고';
          setTimeout(function () {
            if (reportArm.btn === reportBtn
              && performance.now() - reportArm.at > 6000) {
              reportArm = { key: '', at: 0, btn: null };
              if (!reportBtn.disabled) reportBtn.textContent = '신고';
            }
          }, 6100);
          return;
        }
        if (now - reportArm.at < 600) return; // cycle 700 dwell
        reportArm = { key: '', at: 0, btn: null };
        reportPeer(msg, reportBtn);
      });
      line.appendChild(blockBtn);
      line.appendChild(reportBtn);
    }
    if (action === 'hold') line.dataset.pending = '1';
    chatLog.appendChild(line);
    while (chatLog.children.length > 80) {
      var first = chatLog.firstChild;
      // Cycle 200: trimming the oldest line must not shift what a
      // history reader is looking at (line height + 5px flex gap).
      var trimH = (first.offsetHeight || 0) + 5;
      if (first.dataset && first.dataset.pending) {
        chatPendingNew = Math.max(0, chatPendingNew - 1);
      }
      chatLog.removeChild(first);
      if (action === 'hold' && panelOpen) {
        chatLog.scrollTop = Math.max(0, chatLog.scrollTop - trimH);
      }
    }
    if (action === 'bottom') {
      chatLog.scrollTop = chatLog.scrollHeight;
      chatPinned = true;
      clearChatPending();
    } else {
      chatPendingNew += 1;
      renderChatJump();
    }
  }
  function blockPeer(id, nick) {
    if (!id || id === myId || isBlocked(id)) return;
    blockedList.push({ id: id, nick: mpSanitizeNickname(nick) });
    saveBlocked(); // session flags peer.blocked + recounts visible
    refreshOnlineCount();
    // Cycle 196: blocking must hide the player, not just mute chat:
    // drop the avatar mesh now and purge their lines from the log.
    removeMesh(id);
    if (chatLog) {
      var removed = 0;
      // Cycle 200: purging lines above the viewport must not shift
      // a history reader; held lines of the blocked peer also stop
      // counting toward the jump pill.
      var purgeShift = 0;
      var logOpen = chatPanel && !chatPanel.classList.contains('hidden');
      Array.from(chatLog.children).forEach(function (line) {
        if (line.dataset.peerId === id) {
          if (logOpen && !chatPinned) {
            var rel = line.offsetTop - chatLog.offsetTop;
            if (rel + line.offsetHeight <= chatLog.scrollTop) {
              purgeShift += line.offsetHeight + 5;
            }
          }
          if (line.dataset.pending) {
            chatPendingNew = Math.max(0, chatPendingNew - 1);
          }
          line.remove(); removed += 1;
        }
      });
      if (purgeShift) {
        chatLog.scrollTop = Math.max(0, chatLog.scrollTop - purgeShift);
      }
      renderChatJump();
      if (removed && chatPanel && chatPanel.classList.contains('hidden')) {
        chatUnread = Math.max(0, chatUnread - removed);
        renderChatBadge();
      }
    }
    renderSettings();
    toast(mpSanitizeNickname(nick) + ' 님을 차단했어요. 이 플레이어의 아바타와 채팅이 더 이상 보이지 않아요.');
  }
  function unblockPeer(id) {
    blockedList = blockedList.filter(function (b) { return b.id !== id; });
    saveBlocked();
    refreshOnlineCount();
    renderSettings();
  }
  function reportPeer(msg, btn) {
    if (btn && btn.disabled) return;
    var res = mpAddReport(loadJsonList(REPORTS_KEY), msg,
      new Date().toISOString());
    if (btn) btn.disabled = true;
    if (!res.added) {
      toast('이미 신고한 메시지예요.');
      return;
    }
    try { localStorage.setItem(REPORTS_KEY, JSON.stringify(res.reports)); } catch (e) { /* private mode */ }
    toast('신고가 이 기기에 기록됐어요. 차단하면 이 플레이어의 아바타와 채팅이 보이지 않아요.');
  }
  function sendChatUi(rawText) {
    var text = mpSanitizeChat(rawText);
    if (!text) return;
    if (!session || status !== 'online') {
      toast('아직 접속 중이 아니에요. 연결되면 채팅할 수 있어요.');
      return;
    }
    var snap = localSnapshot();
    var res = session.sendChat(text, chatScope,
      snap ? snap.player : { x: 0, z: 0 }, snap ? snap.zone : lastZone, Date.now());
    if (!res.ok) {
      if (res.reason === 'rate') toast('너무 빨리 보내고 있어요. 잠시만 기다려 주세요.');
      return;
    }
    if (chatInput && chatInput.value === rawText) {
      chatInput.value = '';
      chatDrafts[res.msg.scope] = '';
      saveChatDrafts(); // cycle 721: sent draft is spent
    }
    appendChatLog(res.msg, true);
    if (res.msg.scope === 'near') showOwnBubble(res.msg.text);
  }
  function onRemoteChat(msg) {
    if (isBlocked(msg.id)) return; // cycle 196 (core drops too)
    if (msg.scope === 'near' && !msg.nearby) return; // out of earshot
    appendChatLog(msg, false);
    if (msg.scope === 'near') showPeerBubble(msg.id, msg.text);
    if (chatPanel && chatPanel.classList.contains('hidden')) {
      chatUnread += 1;
      renderChatBadge();
    }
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
    if (chatBtn) {
      var chatShow = configured && settings.enabled && started;
      chatBtn.classList.toggle('hidden', !chatShow);
      if (!chatShow) setChatOpen(false);
    }
    if (blockedEl) {
      blockedEl.textContent = '';
      if (blockedList.length) {
        blockedEl.appendChild(el('div', 'controls-hint',
          '차단한 플레이어 ' + blockedList.length + '명'));
        blockedList.forEach(function (b) {
          var row = el('div', 'mp-blocked-row');
          row.appendChild(el('span', 'mp-blocked-nick', b.nick));
          var un = el('button', 'mp-chat-act', '차단 해제');
          un.type = 'button';
          un.addEventListener('click', function () { unblockPeer(b.id); });
          row.appendChild(un);
          blockedEl.appendChild(row);
        });
      }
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
    var label = mpClampGraphemes(nick || '', 12);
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
      var gearKey = window.KotobaAvatarGear
        ? window.KotobaAvatarGear.encodeEquipped(peer.gear).join(',') : '';
      if (m.gearKey !== gearKey && window.KotobaAvatarGear) {
        window.KotobaAvatarGear.applyToHero(m.hero, peer.gear, THREE, window.KotobaToon);
        m.gearKey = gearKey;
      }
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
    m = { hero: hero, label: label, ring: ring, nick: peer.nick, gearKey: null };
    if (window.KotobaAvatarGear) {
      window.KotobaAvatarGear.applyToHero(hero, peer.gear, THREE, window.KotobaToon);
      m.gearKey = window.KotobaAvatarGear.encodeEquipped(peer.gear).join(',');
    }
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


  // ---- Speech bubbles (nearby chat) ----
  function makeBubbleSprite(text) {
    var canvas = document.createElement('canvas');
    canvas.width = 384; canvas.height = 168;
    var ctx = canvas.getContext('2d');
    ctx.font = '700 34px system-ui, sans-serif';
    var maxW = 330;
    var words = String(text).split(' ');
    var lines = [];
    var line = '';
    words.forEach(function (w) {
      var trial = line ? line + ' ' + w : w;
      if (ctx.measureText(trial).width > maxW && line) {
        lines.push(line);
        line = w;
      } else {
        line = trial;
      }
      while (ctx.measureText(line).width > maxW && line.length > 1) {
        // Cycle 255: hard-wrap on grapheme boundaries so a long
        // emoji word is never cut into lone surrogates.
        var glyphs = (typeof Intl !== 'undefined' && Intl.Segmenter)
          ? Array.from(new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(line), function (p) { return p.segment; })
          : Array.from(line);
        if (glyphs.length <= 1) break;
        var cut = glyphs.length - 1;
        while (cut > 1 && ctx.measureText(glyphs.slice(0, cut).join('')).width > maxW) cut--;
        lines.push(glyphs.slice(0, cut).join(''));
        line = glyphs.slice(cut).join('');
      }
    });
    if (line) lines.push(line);
    lines = lines.slice(0, 3);
    if (lines.length === 3) lines[2] = mpClampGraphemes(lines[2], 14) + '…';
    var wMax = 0;
    lines.forEach(function (l) { wMax = Math.max(wMax, ctx.measureText(l).width); });
    var bw = Math.min(368, Math.max(110, wMax + 44));
    var bh = lines.length * 42 + 30;
    var x = (384 - bw) / 2;
    var y = 168 - bh - 22;
    ctx.fillStyle = 'rgba(255,253,247,0.96)';
    ctx.strokeStyle = 'rgba(90,75,50,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, 20);
    else ctx.rect(x, y, bw, bh);
    ctx.fill(); ctx.stroke();
    // Tail pointing down at the avatar.
    ctx.beginPath();
    ctx.moveTo(384 / 2 - 12, y + bh - 2);
    ctx.lineTo(384 / 2 + 12, y + bh - 2);
    ctx.lineTo(384 / 2, 164);
    ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#3a3428';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    lines.forEach(function (l, i) {
      ctx.fillText(l, 192, y + 24 + i * 42 + 12);
    });
    var tex = new THREE.CanvasTexture(canvas);
    var sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthTest: false
    }));
    sprite.scale.set(3.9, 1.7, 1);
    sprite.renderOrder = 21;
    return sprite;
  }
  function showPeerBubble(peerId, text) {
    if (isBlocked(peerId)) return; // cycle 196
    var peer = null;
    if (session) peer = session.peers.get(peerId);
    if (!peer) peer = debugPeers.get(peerId);
    if (!peer) return;
    var m = ensureMesh(peer);
    if (!m) return;
    if (m.bubble) { m.hero.root.remove(m.bubble); disposeObject(m.bubble); }
    m.bubble = makeBubbleSprite(text);
    m.bubble.position.y = 4.05;
    m.hero.root.add(m.bubble);
    m.bubbleUntil = performance.now() + 4500;
  }
  function showOwnBubble(text) {
    var scene = window.KotobaGame && window.KotobaGame.getScene
      ? window.KotobaGame.getScene() : null;
    if (!scene) return;
    if (ownBubble) { scene.remove(ownBubble.sprite); disposeObject(ownBubble.sprite); }
    var sprite = makeBubbleSprite(text);
    scene.add(sprite);
    ownBubble = { sprite: sprite, until: performance.now() + 4500 };
  }

  // ---- Supabase transport ----
  var scriptVersion = '';
  try {
    var m = document.currentScript && document.currentScript.src.match(/[?&]v=([^&]+)/);
    if (m) scriptVersion = '?v=' + m[1];
  } catch (e) { /* unversioned */ }
  // Cycle 228: deduped in-flight load with timeout. A stalled
  // script previously left status 'connecting' forever, so the
  // retry path (scheduleRetry) never ran. On timeout/error the
  // cache + element clear and connect()'s catch schedules a retry.
  var sdkPromise = null;
  var sdkAttempt = 0;
  function loadSupabaseSdk() {
    if (window.supabase && window.supabase.createClient) return Promise.resolve();
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      var settled = false;
      var timer = setTimeout(function () { fail(new Error('timeout')); }, 10000);
      function fail(e) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        sdkPromise = null;
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(e);
      }
      // Vendored locally (js/lib/supabase.min.js): no CDN dependency,
      // works offline after first fetch, lazy so boot pays nothing.
      // Cycle 228: cache-bust retries — a fresh element with the
      // same URL can join the stalled fetch instead of refetching.
      s.src = 'js/lib/supabase.min.js' + scriptVersion +
        (sdkAttempt ? (scriptVersion ? '&r=' : '?r=') + sdkAttempt : '');
      sdkAttempt++;
      s.async = true;
      s.onload = function () {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve();
      };
      s.onerror = function () { fail(new Error('supabase sdk load failed')); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  }
  function presenceMeta() {
    var gear = [];
    try {
      var study = window.KotobaStudy;
      if (window.KotobaAvatarGear && study && study.getAvatarGear) {
        gear = window.KotobaAvatarGear.encodeEquipped(study.getAvatarGear().equipped);
      }
    } catch (e) { /* gear optional */ }
    return { id: myId, nick: settings.nick, color: myColor, zone: lastZone, gear: gear };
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
          resyncPresence = null;
        }
      };
      session = new MpSession({
        selfId: myId,
        selfNick: settings.nick,
        blocked: blockedList.map(function (b) { return b.id; }),
        transport: transport,
        onChat: onRemoteChat,
        onPeerJoin: function (peer) {
          ensureMesh(peer);
          // Cycle 189: throttle join toasts (initial sync + floods).
          var nowMs = Date.now();
          if (started && !isBlocked(peer.id) && nowMs - lastJoinToastAt >= 5000) {
            lastJoinToastAt = nowMs;
            toast(peer.nick + ' 님이 시부야에 왔어요');
          }
        },
        onPeerLeave: function (peer) { removeMesh(peer.id); },
        onCount: function (n) { onlineCount = n; renderSettings(); }
      });
      // Cycle 193: replay the client's current presence state into
      // the session so peers who left while we were backgrounded
      // are pruned even if their leave event was missed.
      resyncPresence = function () {
        if (presenceCb && channel) {
          presenceCb({ type: 'sync', peers: flattenPresence(channel.presenceState()) });
        }
      };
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

  // ---- Cycle 193: background-return resync ----
  function handleReturn(persisted) {
    var hiddenMs = hiddenAt ? Date.now() - hiddenAt : 0;
    hiddenAt = 0;
    var action = mpResyncAction(hiddenMs, {
      configured: configured, enabled: settings.enabled, started: started,
      hasSession: !!session, status: status, persisted: !!persisted
    });
    if (action === 'connect') {
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
      retryDelay = 2000;
      connect();
    } else if (action === 'reconnect') {
      disconnect('idle');
      retryDelay = 2000;
      connect();
    } else if (action === 'retrack') {
      if (resyncPresence) resyncPresence();
      trackPresence();
      if (session) session.lastSent = null; // force an immediate pos packet
      renderSettings();
    }
    return action;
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
      zone: mpZoneOf(st.mode, st.activeShop && st.activeShop.id, st.dungeonFloor, st.dungeonId)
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
      localSpeed += (Math.min(inst, 30) - localSpeed) * mpRateDampFactor(6, dt);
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
      // Cycle 196: never build/render a blocked player's avatar.
      if (peer.blocked || isBlocked(peer.id)) {
        var bm = meshes.get(peer.id);
        if (bm) bm.hero.root.visible = false;
        continue;
      }
      var m = ensureMesh(peer);
      if (!m) continue;
      var visible = peer.track.isFresh(nowMs) && peer.track.zone === snap.zone && snap.mode !== 'title';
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
      if (m.bubble && nowMs > m.bubbleUntil) {
        m.hero.root.remove(m.bubble);
        disposeObject(m.bubble);
        m.bubble = null;
      }
    }
    if (ownBubble) {
      if (nowMs > ownBubble.until) {
        if (ownBubble.sprite.parent) ownBubble.sprite.parent.remove(ownBubble.sprite);
        disposeObject(ownBubble.sprite);
        ownBubble = null;
      } else {
        ownBubble.sprite.position.set(p.x, (p.y || 0) + 4.05, p.z);
        ownBubble.sprite.visible = snap.mode !== 'title';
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
    // Cycle 190: re-track presence so peers see new equipped gear.
    window.addEventListener('kotoba:avatar-gear', function () { trackPresence(); });
    window.addEventListener('online', function () {
      if (configured && settings.enabled && started && !session) {
        if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
        retryDelay = 2000;
        connect();
      }
    });
    // Cycle 193: background return. rAF and the position heartbeat
    // stop while hidden and mobile OSes kill the socket silently,
    // so resync presence/position explicitly on return instead of
    // trusting a stale 'online' status.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) hiddenAt = Date.now();
      else handleReturn(false);
    });
    window.addEventListener('pagehide', function () { hiddenAt = Date.now(); });
    window.addEventListener('pageshow', function (e) {
      // persisted = bfcache restore: the socket is definitely dead.
      if (e.persisted || hiddenAt) handleReturn(!!e.persisted);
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
          blocked: !!peer.blocked,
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
          gear: window.KotobaAvatarGear
            ? window.KotobaAvatarGear.decodeEquipped(item.gear) : {},
          debugOrbit: item.staleMs ? null : {
            radius: item.radius || 4 + idx * 1.5,
            speed: item.speed || 0.35,
            phase: item.phase || idx * 2.1
          }
        };
        // Cycle 193 QA: a peer whose heartbeat stopped staleMs ago
        // (backgrounded tab / missed leave) at a fixed position.
        if (item.staleMs) {
          peer.track.push({
            id: id, x: item.x || 2, y: 0, z: item.z || 0,
            yaw: 0, spd: 0, zone: 'city'
          }, performance.now() - item.staleMs);
        }
        debugPeers.set(id, peer);
        ensureMesh(peer);
      });
      refreshOnlineCount();
      if (pill) {
        pill.classList.remove('hidden');
        pill.textContent = '👥 ' + onlineCount + '명 접속 중';
      }
      return debugPeers.size;
    },
    sendChat: function (text, scope) {
      if (scope) setChatScope(scope);
      sendChatUi(text);
    },
    openChat: function () { setChatOpen(true); },
    getBlocked: function () { return blockedList.slice(); },
    // QA/capture only: block/unblock by id (same path as chat UI).
    _debugBlock: function (id, nick) { blockPeer(id, nick); },
    _debugUnblock: function (id) { unblockPeer(id); },
    _debugMeshState: function (id) {
      var m = meshes.get(id);
      return m ? { exists: true, visible: m.hero.root.visible }
        : { exists: false, visible: false };
    },
    _debugChatScrollState: function () {
      return {
        pinned: chatPinned, pending: chatPendingNew,
        scrollTop: chatLog ? chatLog.scrollTop : 0,
        scrollHeight: chatLog ? chatLog.scrollHeight : 0,
        clientHeight: chatLog ? chatLog.clientHeight : 0,
        jumpVisible: !!(chatJumpBtn &&
          !chatJumpBtn.classList.contains('hidden')),
        jumpText: chatJumpBtn ? chatJumpBtn.textContent : ''
      };
    },
    _debugChatLines: function () {
      if (!chatLog) return [];
      return Array.from(chatLog.children).map(function (l) {
        return l.dataset.peerId || '';
      });
    },
    // QA/capture only: simulate an incoming nearby message from the
    // first debug peer (or a log-only sender when none is injected).
    _debugChat: function (text, nick, scope) {
      var first = debugPeers.values().next().value;
      var msg = {
        id: first ? first.id : 'debug-chat',
        nick: mpSanitizeNickname(nick || (first && first.nick) || '하루'),
        text: mpCleanChat(text || 'こんにちは！'),
        scope: scope === 'all' ? 'all' : 'near',
        nearby: true
      };
      onRemoteChat(msg);
      return msg.text;
    },
    // QA/capture only: simulate a background return after hiddenMs.
    _debugHandleReturn: function (hiddenMs, persisted) {
      hiddenAt = Date.now() - (hiddenMs || 0);
      return handleReturn(!!persisted);
    },
    _debugClear: function () {
      debugPeers.forEach(function (peer) { removeMesh(peer.id); });
      debugPeers.clear();
      renderSettings();
    }
  };
})();
