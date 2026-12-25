(function () {
  let ctx = null;
  // Sound on/off persists across visits (cycle 11); default on.
  let enabled = true;
  try { enabled = localStorage.getItem('kotoba_sound_on') !== '0'; } catch (e) {}
  // Cycle 19: separate BGM / SFX volumes (voice follows SFX so study
  // listening survives turning the music down). Persisted 0..1.
  let bgmVol = 1;
  let sfxVol = 1;
  // Cycle 265: voice speed. Recorded MP3s and browser TTS both ran
  // at one fixed rate (TTS 1.02), so a learner who could not catch
  // a line had no way to hear it slower -- the single most common
  // listening-study control. 0.6x..1.25x, default 1, persisted with
  // the volumes; pitch is preserved on MP3 playback.
  /*VOICE-RATE-CORE-START*/
  function normalizeVoiceRate(v) {
    var n = Number(v);
    if (!Number.isFinite(n)) return 1;
    return Math.max(0.6, Math.min(1.25, Math.round(n * 20) / 20));
  }
  /*VOICE-RATE-CORE-END*/
  let voiceRate = 1;
  try {
    const v = JSON.parse(localStorage.getItem('kotoba_volumes_v1') || 'null');
    if (v && typeof v === 'object') {
      if (Number.isFinite(v.bgm)) bgmVol = Math.max(0, Math.min(1, v.bgm));
      if (Number.isFinite(v.sfx)) sfxVol = Math.max(0, Math.min(1, v.sfx));
      voiceRate = normalizeVoiceRate(v.voiceRate);
    }
  } catch (e) {}
  function saveVolumes() {
    try { localStorage.setItem('kotoba_volumes_v1', JSON.stringify({ bgm: bgmVol, sfx: sfxVol, voiceRate: voiceRate })); } catch (e) {}
  }
  let sfxGain = null;
  let musicGain = null;   // BGM bus (ducked under voices)
  let musicFilter = null;
  let activeAudio = null;
  let sequenceToken = 0;

  // Cycle 225: AudioContext interruption recovery. On iOS Safari an
  // incoming call, Siri, an alarm, another app taking audio focus, or
  // a Bluetooth/AirPods route change moves the context to the
  // non-standard 'interrupted' state while the page stays visible.
  // ensureCtx only resumed 'suspended', and nothing listened for
  // statechange, so BGM/SFX stayed dead until reload even though the
  // player kept tapping (every tone called ensureCtx and skipped).
  // Recovery is allowed only while visible and unmuted, so it never
  // fights the cycle 223 hidden-tab suspend or the mute toggle.
  /*AUDIO-CTX-CORE-START*/
  function audioContextRecoveryDecision(state, hidden, soundEnabled) {
    if (hidden || !soundEnabled) return 'none';
    return state === 'suspended' || state === 'interrupted' ? 'resume' : 'none';
  }
  /*AUDIO-CTX-CORE-END*/
  function recoverAudioContext() {
    if (!ctx) return 'none';
    const action = audioContextRecoveryDecision(ctx.state,
      typeof document !== 'undefined' && !!document.hidden, enabled);
    if (action === 'resume') {
      try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    }
    return action;
  }

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) {
        ctx = new AC();
        sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVol; sfxGain.connect(ctx.destination);
        musicFilter = ctx.createBiquadFilter();
        musicFilter.type = 'lowpass'; musicFilter.frequency.value = 2400; musicFilter.Q.value = 0.4;
        musicGain = ctx.createGain(); musicGain.gain.value = 0;
        musicFilter.connect(musicGain); musicGain.connect(ctx.destination);
        // One resume attempt per state change: a successful resume
        // lands in 'running' (decision 'none'), and a refused one
        // produces no further statechange, so this cannot loop.
        if (ctx.addEventListener) ctx.addEventListener('statechange', recoverAudioContext);
      }
    }
    recoverAudioContext();
    return ctx;
  }

  // Cycle 249: stale SFX burst on return. Arpeggio SFX (levelUp,
  // golden, wisp, reward...) schedule their later notes with
  // setTimeout, and hiding the tab suspends the context (cycle
  // 223) while those timers still fire. tone() scheduled the
  // oscillators on the suspended context at its frozen
  // currentTime, so every missed note stacked at one instant and
  // blasted as a single chord when the player returned -- the
  // same catch-up burst cycle 247 removed from the BGM scheduler.
  // SFX are instant feedback: a note that cannot sound now is
  // dropped, never queued -- except the first-gesture case, where
  // the context is created 'suspended' and resume() lands a beat
  // later; queueing that first arpeggio is what makes the first
  // tap audible. The queue is capped so a context stuck suspended
  // (autoplay refusal) cannot accumulate a burst either.
  /*SFX-TONE-CORE-START*/
  function sfxToneDecision(state, hidden, soundEnabled, queuedWhileSuspended) {
    if (!soundEnabled || hidden) return 'drop';
    if (state === 'running') return 'play';
    if (state === 'suspended') {
      const queued = Math.max(0, Math.floor(Number(queuedWhileSuspended) || 0));
      return queued < 8 ? 'queue' : 'drop';
    }
    return 'drop';
  }
  /*SFX-TONE-CORE-END*/
  let sfxQueuedWhileSuspended = 0;

  function tone(freq, endFreq, dur, type, vol) {
    const c = ensureCtx();
    if (!c) return;
    const decision = sfxToneDecision(c.state, isDocumentHidden(), enabled,
      sfxQueuedWhileSuspended);
    if (decision === 'drop') return;
    if (decision === 'queue') sfxQueuedWhileSuspended++;
    else sfxQueuedWhileSuspended = 0;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(vol || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(sfxGain || c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  // --- Cycle 12 voice priority channel ---------------------------------
  // One voice at a time. Priorities (lower = stronger):
  //   P0 learning sequence / explicit playback (speakJP, playSequence)
  //   P1 NPC / pet dialogue (playVoice default)
  //   P2 item use, P3 item pickup / gather (playItemVoice)
  // A stronger (or equal, except P3) request preempts; a weaker one is
  // dropped without touching the current voice — item pickup chatter can
  // no longer cut off an NPC line. Every accepted/dropped request gets
  // its onEnd called exactly once, and BGM ducking is owned by the
  // channel so preemption cannot leak the duck counter.
  let voiceChan = null; // { prio, done, onEnd }

  // Cycle 223: voice follows tab visibility. The BGM context already
  // suspends while hidden, but voice MP3s (HTMLAudioElement) and
  // browser TTS kept talking into other apps, and a lesson sequence
  // advanced step by step unseen. Now hiding pauses the live voice
  // (MP3 + TTS), a voice requested while hidden is dropped, a
  // sequence step that lands while hidden waits for the return, and
  // showing the tab resumes exactly what was paused.
  /*VOICE-VIS-CORE-START*/
  function voiceVisibilityDecision(hidden, hasLiveVoice, pausedByVisibility, soundEnabled) {
    if (hidden) return hasLiveVoice && !pausedByVisibility ? 'pause' : 'none';
    if (!pausedByVisibility) return 'none';
    return soundEnabled ? 'resume' : 'stop';
  }
  function voiceStartDecision(hidden) {
    return hidden ? 'drop' : 'start';
  }
  /*VOICE-VIS-CORE-END*/
  let voicePausedByVisibility = false;
  let pendingVoiceStart = null; // sequence step waiting for visibility

  // Cycle 227: voice playback watchdog. A recorded MP3 whose network
  // stalls mid-load fires neither 'ended' nor 'error', and browser TTS
  // sometimes never fires onend/onerror — either way the voice channel
  // stayed held forever: BGM ducked, weaker voices dropped, and a
  // lesson sequence froze on its highlight until reload. The watchdog
  // bounds every playback: a generous deadline from the text length
  // (tightened to the real duration once metadata loads), plus an
  // 8-second no-progress stall check for MP3s that started then froze.
  // Hidden/paused time never counts (cycle 223 pause must not trip it).
  /*VOICE-WATCHDOG-CORE-START*/
  function voiceWatchdogMs(textLength, durationSec, rate) {
    // Cycle 265: slower playback stretches the real duration, so
    // the deadline scales by 1/rate or the watchdog would cut a
    // 0.6x line off and fall back to TTS mid-sentence.
    const r = normalizeVoiceRate(rate === undefined ? 1 : rate);
    if (Number.isFinite(durationSec) && durationSec > 0) {
      return Math.min(150000, Math.max(6000, durationSec * 1000 / r + 5000));
    }
    const chars = Math.max(0, Math.floor(Number(textLength) || 0));
    return Math.min(100000, Math.max(10000, (8000 + chars * 500) / r));
  }
  function voiceWatchdogAction(hidden, elapsedMs, deadlineMs, sinceProgressMs, hasProgressSignal) {
    if (hidden) return 'wait';
    if (elapsedMs > deadlineMs) return 'fire';
    if (hasProgressSignal && elapsedMs > 8000 && sinceProgressMs > 8000) return 'fire';
    return 'wait';
  }
  /*VOICE-WATCHDOG-CORE-END*/
  let activeWatchdog = null;
  function armVoiceWatchdog(chan, text, getProgress, onFire) {
    const wd = {
      chan,
      startedAt: Date.now(),
      deadlineMs: voiceWatchdogMs(text ? String(text).length : 0, NaN, voiceRate),
      lastProgress: null,
      lastProgressAt: Date.now(),
      lastCheckAt: Date.now(),
      timer: null,
      cleared: false,
      clear() {
        if (wd.cleared) return;
        wd.cleared = true;
        if (wd.timer) clearTimeout(wd.timer);
        if (activeWatchdog === wd) activeWatchdog = null;
      },
      setDuration(durationSec) {
        if (wd.cleared) return;
        // Metadata arrived: the remaining playback is bounded by the
        // real duration, not the text-length estimate.
        wd.deadlineMs = (Date.now() - wd.startedAt) + voiceWatchdogMs(0, durationSec, voiceRate);
      },
    };
    const check = () => {
      if (wd.cleared) return;
      if (chan.done || voiceChan !== chan) { wd.clear(); return; }
      const now = Date.now();
      const hidden = isDocumentHidden() || voicePausedByVisibility;
      if (hidden || wd.wasHidden) {
        // Paused-by-visibility time does not count toward the deadline
        // (background timers are throttled, so shift by the real gap;
        // the first visible check after a hidden stretch shifts too).
        const gap = now - wd.lastCheckAt;
        wd.startedAt += gap;
        wd.lastProgressAt += gap;
      }
      wd.wasHidden = hidden;
      wd.lastCheckAt = now;
      let hasProgressSignal = false;
      if (getProgress) {
        let progress = null;
        try { progress = getProgress(); } catch (e) {}
        if (Number.isFinite(progress)) {
          hasProgressSignal = progress > 0;
          if (wd.lastProgress === null || progress > wd.lastProgress + 0.05) {
            wd.lastProgress = progress;
            wd.lastProgressAt = now;
          }
        }
      }
      const action = voiceWatchdogAction(hidden, now - wd.startedAt,
        wd.deadlineMs, now - wd.lastProgressAt, hasProgressSignal);
      if (action === 'fire') {
        wd.clear();
        onFire();
        return;
      }
      wd.timer = setTimeout(check, 2000);
    };
    wd.timer = setTimeout(check, 2000);
    activeWatchdog = wd;
    return wd;
  }
  function isDocumentHidden() {
    return typeof document !== 'undefined' && !!document.hidden;
  }
  function whenVoiceVisible(fn) {
    pendingVoiceStart = fn;
    voicePausedByVisibility = true;
  }
  function syncVoiceVisibility(forceHidden) {
    const action = voiceVisibilityDecision(forceHidden === true || isDocumentHidden(),
      !!(voiceChan && !voiceChan.done), voicePausedByVisibility, enabled);
    if (action === 'pause') {
      voicePausedByVisibility = true;
      if (activeAudio) { try { activeAudio.pause(); } catch (e) {} }
      if (window.speechSynthesis) {
        try { window.speechSynthesis.pause(); } catch (e) {}
      }
    } else if (action === 'resume') {
      voicePausedByVisibility = false;
      if (window.speechSynthesis) {
        try { window.speechSynthesis.resume(); } catch (e) {}
      }
      if (activeAudio) {
        const a = activeAudio;
        try {
          const pr = a.play();
          if (pr && typeof pr.catch === 'function') {
            pr.catch(() => { if (a._kotobaFallback) a._kotobaFallback(); });
          }
        } catch (e) { if (a._kotobaFallback) a._kotobaFallback(); }
      }
      const pending = pendingVoiceStart;
      pendingVoiceStart = null;
      if (pending) pending();
    } else if (action === 'stop') {
      voicePausedByVisibility = false;
      pendingVoiceStart = null;
      stopVoice();
    }
  }

  function finishVoice(chan) {
    if (!chan || chan.done) return;
    chan.done = true;
    if (voiceChan === chan) {
      voiceChan = null;
      duckMusic(false);
    }
    if (chan.onEnd) chan.onEnd();
  }

  function haltVoiceOutput() {
    if (activeWatchdog) activeWatchdog.clear();
    sequenceToken++;
    voicePausedByVisibility = false;
    pendingVoiceStart = null;
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.currentTime = 0;
      } catch (e) {}
      activeAudio = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch (e) {}
    }
  }

  function stopVoice() {
    const chan = voiceChan;
    haltVoiceOutput();
    if (chan) finishVoice(chan);
    resetDuck();
  }

  // Returns the channel for this request, or null if dropped (onEnd has
  // already been called exactly once in that case).
  function acquireVoice(prio, onEnd) {
    if (!enabled || voiceStartDecision(isDocumentHidden()) === 'drop') {
      if (onEnd) onEnd();
      return null;
    }
    const cur = voiceChan;
    if (cur && !cur.done && (prio > cur.prio || prio === 3)) {
      if (onEnd) onEnd();
      return null;
    }
    if (cur && !cur.done) {
      haltVoiceOutput();
      finishVoice(cur); // preempted: notify exactly once, duck released
    }
    const chan = { prio, done: false, onEnd: onEnd || null };
    voiceChan = chan;
    duckMusic(true);
    return chan;
  }

  // Recorded-voice manifest (scripts/generate_voice_manifest.mjs):
  // static lines (quest dialogue, word readings, example sentences)
  // have Gemini TTS MP3s at assets/audio/voice/<key>.mp3. The key is
  // FNV-1a over the exact runtime text; anything not in the manifest
  // (dynamic composition text, legacy deck cards) keeps the browser
  // speechSynthesis fallback below.
  let voiceFileSet = null;
  function recordedVoiceUrl(text) {
    if (!text || !Array.isArray(window.KOTOBA_VOICE_FILES)) return null;
    if (!voiceFileSet) voiceFileSet = new Set(window.KOTOBA_VOICE_FILES);
    const t = String(text).trim();
    let h = 0x811c9dc5;
    for (let i = 0; i < t.length; i++) {
      h ^= t.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    const key = `v${h.toString(36)}_${t.length}`;
    return voiceFileSet.has(key) ? `assets/audio/voice/${key}.mp3` : null;
  }

  // Cycle 64: can the player actually hear a spoken line right now?
  // Listening review cards are graded on what was heard, so a muted
  // game, zero SFX volume (voice follows SFX), or a device with no
  // Japanese TTS voice and no recorded MP3 for this exact text must
  // not be graded as a listening miss. An empty voice list means the
  // browser has not loaded voices yet (Chrome loads them async) —
  // treat that as available rather than disabling listening for
  // everyone on first paint; a loaded list with no ja voice is a
  // real "cannot hear Japanese" signal.
  function japaneseTtsAvailable() {
    if (!window.speechSynthesis || typeof window.speechSynthesis.getVoices !== 'function') return false;
    let voices = [];
    try { voices = window.speechSynthesis.getVoices() || []; } catch (e) { return false; }
    if (!voices.length) return true;
    return voices.some((v) => /^ja([-_]|$)/i.test(String(v.lang || '')));
  }
  function voiceGate(text) {
    if (!enabled) return { audible: false, reason: 'sound-off' };
    if (!(sfxVol > 0.01)) return { audible: false, reason: 'sfx-zero' };
    if (recordedVoiceUrl(text) || japaneseTtsAvailable()) return { audible: true, reason: 'ok' };
    return { audible: false, reason: 'no-voice' };
  }
  if (window.speechSynthesis && 'onvoiceschanged' in window.speechSynthesis) {
    // Warm the voice list so the gate sees real voices by review time.
    try { window.speechSynthesis.getVoices(); } catch (e) {}
  }

  // Speak on an already-acquired channel; onStep fires only if the
  // channel is still the live one (preemption already notified onEnd).
  function speakOnChannel(text, chan, onStep) {
    const step = () => { if (!chan.done && voiceChan === chan && onStep) onStep(); };
    if (isDocumentHidden()) { whenVoiceVisible(() => speakOnChannel(text, chan, onStep)); return; }
    if (!text || !window.speechSynthesis) {
      // The silent fallback timer must not advance a sequence unseen.
      setTimeout(() => { if (isDocumentHidden()) whenVoiceVisible(step); else step(); }, text ? 350 : 0);
      return;
    }
    try {
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = 1.02 * voiceRate;
      u.volume = sfxVol;
      let handled = false;
      const done = () => {
        if (handled) return;
        handled = true;
        if (watchdog) watchdog.clear();
        step();
      };
      // TTS has no progress signal; the text-length deadline is the
      // bound. On fire, cancel so a late utterance cannot overlap the
      // next line, then advance exactly once.
      const watchdog = armVoiceWatchdog(chan, text, null, () => {
        try { window.speechSynthesis.cancel(); } catch (e) {}
        done();
      });
      u.onend = done;
      u.onerror = done;
      window.speechSynthesis.speak(u);
    } catch (e) {
      step();
    }
  }

  // Cycle 69: fallbackText is the manifest lookup key (the surface
  // sentence the MP3 was generated from); ttsText, when given, is
  // what browser TTS actually speaks — the kana reading, so kanji
  // readings are not guessed (行く etc.) when no MP3 exists.
  function playOnChannel(audioUrl, fallbackText, chan, onStep, ttsText) {
    if (chan.done) return;
    // A sequence step landing while hidden (unpausable TTS, timer
    // fallback) waits for the tab to return instead of talking unseen.
    if (isDocumentHidden()) {
      whenVoiceVisible(() => playOnChannel(audioUrl, fallbackText, chan, onStep, ttsText));
      return;
    }
    const step = () => { if (!chan.done && voiceChan === chan && onStep) onStep(); };
    if (!audioUrl) audioUrl = recordedVoiceUrl(fallbackText);
    if (!audioUrl) {
      speakOnChannel(ttsText || fallbackText, chan, onStep);
      return;
    }
    try {
      const a = new Audio(audioUrl);
      a.volume = sfxVol;
      a.playbackRate = voiceRate;
      try { a.preservesPitch = true; } catch (e) {}
      activeAudio = a;
      let handled = false;
      let watchdog = null;
      const toFallback = () => {
        if (handled) return;
        handled = true;
        if (watchdog) watchdog.clear();
        if (activeAudio === a) activeAudio = null;
        if (!chan.done && voiceChan === chan) speakOnChannel(ttsText || fallbackText, chan, onStep);
      };
      a.onended = () => {
        if (handled) return;
        handled = true;
        if (watchdog) watchdog.clear();
        if (activeAudio === a) activeAudio = null;
        step();
      };
      a.onerror = toFallback;
      // A stalled MP3 fires neither ended nor error; the watchdog
      // routes it to the same TTS fallback as a load error.
      watchdog = armVoiceWatchdog(chan, fallbackText, () => a.currentTime, () => {
        try { a.pause(); } catch (e) {}
        toFallback();
      });
      a.onloadedmetadata = () => { if (watchdog) watchdog.setDuration(a.duration); };
      a._kotobaFallback = toFallback; // resume-after-hide failure path
      const pr = a.play();
      if (pr && typeof pr.catch === 'function') pr.catch(toFallback);
    } catch (e) {
      speakOnChannel(ttsText || fallbackText, chan, onStep);
    }
  }

  // Explicit playback (word/card/TTS buttons): P0 by default. Callers
  // that are ambient (gather fallback) pass a weaker priority. Recorded
  // MP3 wins when the manifest has this exact text; TTS is the fallback.
  function speakJP(text, onEnd, prio, ttsText) {
    if (!text) {
      if (onEnd) onEnd();
      return;
    }
    const chan = acquireVoice(prio == null ? 0 : prio, onEnd);
    if (!chan) return;
    playOnChannel(recordedVoiceUrl(text), text, chan, () => finishVoice(chan), ttsText);
  }

  // NPC / pet dialogue by default (P1); study screens pass P0.
  function playVoice(audioUrl, fallbackText, onEnd, prio, ttsText) {
    const chan = acquireVoice(prio == null ? 1 : prio, onEnd);
    if (!chan) return;
    playOnChannel(audioUrl, fallbackText, chan, () => finishVoice(chan), ttsText);
  }

  // Learning sequence: P0, steps share one channel so nothing weaker
  // can interrupt mid-lesson; preemption notifies onDone exactly once.
  function playSequence(items, onStep, onDone) {
    if (!Array.isArray(items) || !items.length) {
      if (onDone) onDone();
      return;
    }
    const chan = acquireVoice(0, onDone);
    if (!chan) return;
    const myToken = ++sequenceToken;
    let idx = 0;
    function next() {
      if (chan.done || voiceChan !== chan || myToken !== sequenceToken) return;
      // Highlight step must not advance unseen while hidden (223).
      if (isDocumentHidden()) { whenVoiceVisible(next); return; }
      if (idx >= items.length) {
        if (onStep) onStep(-1);
        finishVoice(chan);
        return;
      }
      const curIdx = idx++;
      const item = items[curIdx];
      if (onStep) onStep(curIdx);
      const proceed = () => {
        if (chan.done || voiceChan !== chan) return;
        setTimeout(next, 260);
      };
      playOnChannel(item.audio || null, item.text, chan, proceed);
    }
    next();
  }

  // Item pickup/use voices: studio-recorded MP3s (Gemini TTS, Kore voice)
  // at assets/audio/item/{itemId}_{pickup|use}.mp3 — replaces the awkward
  // browser speechSynthesis reading on item pickup.
  // Use = P2, pickup/gather = P3 (dropped while anything else speaks).
  let lastItemVoiceAt = 0;
  function playItemVoice(itemId, kind, fallbackText) {
    if (!enabled || !itemId) return;
    const now = Date.now();
    if (kind !== 'use' && now - lastItemVoiceAt < 900) return; // avoid spam on magnet loot
    lastItemVoiceAt = now;
    playVoice(`assets/audio/item/${itemId}_${kind || 'pickup'}.mp3`, fallbackText || null, null, kind === 'use' ? 2 : 3);
  }

  // ------------------------------------------------------------------
  // Adaptive procedural BGM (cycle 11). The game had SFX + voices but no
  // music at all, so exploration/dungeon/boss all sounded identical:
  // silence between effects. A tiny lookahead scheduler plays chord-pad
  // + bass + sparse pentatonic plucks generated in WebAudio (no audio
  // files, no copyright, ~0 bytes). Mood follows game mode and switches
  // at bar boundaries; voices duck the music bus so Japanese listening
  // stays clear. Volume is deliberately low — this is a study game.
  // ------------------------------------------------------------------
  const MOODS = {
    // City-pop lo-fi for Shibuya streets / title / interior.
    explore: {
      bpm: 76, padVol: 0.030, bassVol: 0.050, pluckVol: 0.045, pluckChance: 0.42,
      filter: 2600, bassPattern: [0, -1, 7, -1, 0, -1, 7, 4],
      chords: [ // Cmaj7 Am7 Fmaj7 G6 (midi)
        { root: 36, notes: [60, 64, 67, 71] },
        { root: 33, notes: [57, 60, 64, 67] },
        { root: 41, notes: [53, 57, 60, 64] },
        { root: 43, notes: [55, 59, 62, 64] }
      ],
      scale: [72, 74, 76, 79, 81, 84]
    },
    // Darker, sparser dungeon / outskirts.
    dungeon: {
      bpm: 92, padVol: 0.026, bassVol: 0.055, pluckVol: 0.038, pluckChance: 0.30,
      filter: 1700, bassPattern: [0, -1, -1, 0, -1, -1, 10, -1],
      chords: [ // Am F C E
        { root: 33, notes: [57, 60, 64] },
        { root: 29, notes: [53, 57, 60] },
        { root: 36, notes: [55, 60, 64] },
        { root: 40, notes: [56, 59, 64] }
      ],
      scale: [69, 72, 74, 76, 79, 81]
    },
    // Driving boss / purge.
    boss: {
      bpm: 132, padVol: 0.020, bassVol: 0.065, pluckVol: 0.040, pluckChance: 0.55,
      filter: 3200, bassPattern: [0, 0, 12, 0, 0, 0, 10, 12], drums: true,
      chords: [ // Am Am F E
        { root: 33, notes: [57, 60, 64] },
        { root: 33, notes: [57, 60, 64] },
        { root: 29, notes: [53, 57, 60] },
        { root: 40, notes: [56, 59, 64] }
      ],
      scale: [69, 72, 76, 79, 81, 84]
    }
  };
  const MUSIC_LEVEL = 0.85;
  let musicOn = false;
  let mood = 'explore';
  let pendingMood = null;
  let schedTimer = null;
  let nextBarAt = 0;
  let barIndex = 0;
  let duckDepth = 0;
  let melodyIdx = 2;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function applyMusicLevel(fadeSec) {
    if (!ctx || !musicGain) return;
    const target = (enabled && musicOn) ? MUSIC_LEVEL * bgmVol * (duckDepth > 0 ? 0.32 : 1) : 0;
    const now = ctx.currentTime;
    musicGain.gain.cancelScheduledValues(now);
    musicGain.gain.setValueAtTime(musicGain.gain.value, now);
    musicGain.gain.linearRampToValueAtTime(target, now + (fadeSec || 0.4));
  }
  function duckMusic(on) {
    duckDepth = Math.max(0, duckDepth + (on ? 1 : -1));
    applyMusicLevel(on ? 0.15 : 0.5);
  }
  function resetDuck() {
    if (duckDepth !== 0) { duckDepth = 0; applyMusicLevel(0.5); }
  }

  function musicNote(midi, at, dur, type, vol, attack) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = mtof(midi);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(vol, at + (attack || 0.02));
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g); g.connect(musicFilter);
    osc.start(at); osc.stop(at + dur + 0.05);
  }
  function taiko(at, vol) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150, at);
    osc.frequency.exponentialRampToValueAtTime(52, at + 0.16);
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    osc.connect(g); g.connect(musicFilter);
    osc.start(at); osc.stop(at + 0.25);
  }

  function scheduleBar(at) {
    const m = MOODS[mood];
    const beat = 60 / m.bpm;
    const barDur = beat * 4;
    const chord = m.chords[barIndex % m.chords.length];
    if (musicFilter) musicFilter.frequency.setTargetAtTime(m.filter, at, 0.4);
    // Pad: whole-bar chord, slow attack, two detuned triangles per note.
    chord.notes.forEach((n) => {
      musicNote(n, at, barDur + 0.3, 'triangle', m.padVol, 0.5);
      musicNote(n + 0.04, at, barDur + 0.3, 'sine', m.padVol * 0.6, 0.6);
    });
    // Bass: 8th-note pattern (offset -1 = rest).
    m.bassPattern.forEach((off, i) => {
      if (off < 0) return;
      musicNote(chord.root + 12 + off, at + i * beat / 2, beat * 0.55, 'sine', m.bassVol, 0.01);
    });
    // Sparse pentatonic pluck melody (random walk, rests built in).
    for (let i = 0; i < 8; i++) {
      if (Math.random() > m.pluckChance) continue;
      melodyIdx = Math.max(0, Math.min(m.scale.length - 1, melodyIdx + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.25 ? 2 : 1)));
      musicNote(m.scale[melodyIdx], at + i * beat / 2, beat * 0.9, 'triangle', m.pluckVol, 0.005);
    }
    if (m.drums) {
      taiko(at, 0.16); taiko(at + beat * 2, 0.13); taiko(at + beat * 3.5, 0.09);
    }
    barIndex++;
    return barDur;
  }

  // Cycle 247: BGM catch-up burst. The scheduler keeps nextBarAt
  // ~0.35s ahead of the audio clock, ticking every 120ms. A long
  // main-thread stall (GC, shader compile, a heavy save) delays the
  // interval while ctx.currentTime keeps advancing, so nextBarAt
  // falls seconds behind. The old loop then scheduled every missed
  // bar clamped to now+0.03 -- several whole bars (pads, bass,
  // taiko) stacked into one loud chord. Missed bars are dropped:
  // if the next bar is already in the past, resync to just ahead
  // of now and play a single fresh bar.
  /*BGM-SCHED-CORE-START*/
  function bgmScheduleDecision(nextBarAtSec, nowSec) {
    if (!Number.isFinite(nowSec)) return { action: 'wait', at: NaN };
    if (!Number.isFinite(nextBarAtSec) || nextBarAtSec < nowSec) {
      return { action: 'resync', at: nowSec + 0.06 };
    }
    if (nextBarAtSec < nowSec + 0.35) return { action: 'schedule', at: nextBarAtSec };
    return { action: 'wait', at: nextBarAtSec };
  }
  /*BGM-SCHED-CORE-END*/

  function schedulerTick() {
    if (!ctx || !musicOn || !enabled) return;
    for (let guard = 0; guard < 4; guard++) {
      const step = bgmScheduleDecision(nextBarAt, ctx.currentTime);
      if (step.action === 'wait') return;
      if (pendingMood && pendingMood !== mood) { mood = pendingMood; pendingMood = null; barIndex = 0; }
      nextBarAt = step.at + scheduleBar(step.at);
    }
  }

  function startMusic() {
    const c = ensureCtx();
    if (!c || !enabled) return;
    if (musicOn) { applyMusicLevel(0.4); return; }
    musicOn = true;
    barIndex = 0;
    nextBarAt = c.currentTime + 0.06;
    schedulerTick();
    if (schedTimer) clearInterval(schedTimer);
    schedTimer = setInterval(schedulerTick, 120);
    applyMusicLevel(1.2);
  }
  function setMood(next) {
    if (!MOODS[next] || next === mood) { if (next === mood) pendingMood = null; return; }
    pendingMood = next; // takes effect at the next bar boundary
    if (!musicOn) mood = next;
  }

  // Battery: suspend the whole context while the tab is hidden.
  // Cycle 223: voice MP3/TTS pause and resume with visibility too,
  // including bfcache pagehide/pageshow.
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('visibilitychange', () => {
      syncVoiceVisibility();
      if (!ctx) return;
      if (document.hidden) ctx.suspend().catch(() => {});
      else recoverAudioContext(); // cycle 225: suspended or interrupted
    });
    window.addEventListener('pagehide', () => syncVoiceVisibility(true));
    // Cycle 225: a bfcache restore can also return with an
    // interrupted context and no visibilitychange.
    window.addEventListener('pageshow', () => { syncVoiceVisibility(); recoverAudioContext(); });
  }


  // Cycle 18: procedural rain — looped filtered noise, gain-ramped.
  // Starts only after a user gesture created the context; the mute
  // toggle silences it with everything else.
  let rainNodes = null;
  let rainWanted = false;
  function setRain(on) {
    rainWanted = !!on;
    if (!rainWanted) {
      if (rainNodes && ctx) {
        const g = rainNodes.gain;
        g.gain.cancelScheduledValues(ctx.currentTime);
        g.gain.setValueAtTime(g.gain.value, ctx.currentTime);
        g.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
      }
      return;
    }
    const c = ensureCtx();
    if (!c) return;
    if (!rainNodes) {
      const len = c.sampleRate * 2;
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02; // pinkish
        data[i] = last * 3.2;
      }
      const src = c.createBufferSource();
      src.buffer = buf; src.loop = true;
      const filt = c.createBiquadFilter();
      filt.type = 'lowpass'; filt.frequency.value = 1100;
      const gain = c.createGain(); gain.gain.value = 0;
      src.connect(filt); filt.connect(gain); gain.connect(sfxGain || c.destination);
      src.start();
      rainNodes = { src, gain };
    }
    const g = rainNodes.gain;
    g.gain.cancelScheduledValues(c.currentTime);
    g.gain.setValueAtTime(g.gain.value, c.currentTime);
    g.gain.linearRampToValueAtTime(0.045 * sfxVol, c.currentTime + 1.2);
  }

  /*CHEST-APPLAUSE-CORE-START*/
  function chestApplausePlan(special) {
    return special
      ? { claps: 34, durationMs: 1900, coins: 10, creakMs: 420 }
      : { claps: 24, durationMs: 1500, coins: 7, creakMs: 340 };
  }
  /*CHEST-APPLAUSE-CORE-END*/
  // Cycle 418 (user feedback): synthesized applause = many short
  // band-passed noise bursts with random timing/pitch, like a crowd
  // clapping. No audio asset needed; respects enabled/hidden/sfx.
  function noiseBurst(delayMs, freq, vol, durMs) {
    const c = ensureCtx();
    if (!c || !enabled || isDocumentHidden()) return;
    const start = c.currentTime + Math.max(0, delayMs) / 1000;
    const len = Math.max(1, Math.floor(c.sampleRate * durMs / 1000));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const filt = c.createBiquadFilter(); filt.type = 'bandpass';
    filt.frequency.value = freq; filt.Q.value = 1.1;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + durMs / 1000);
    src.connect(filt); filt.connect(gain); gain.connect(sfxGain || c.destination);
    src.start(start); src.stop(start + durMs / 1000 + 0.02);
  }
  function chestOpenSound(special) {
    if (!enabled || isDocumentHidden()) return;
    const plan = chestApplausePlan(special);
    // Latch click + wooden lid creak + thud.
    noiseBurst(0, 2600, 0.22, 45);
    tone(190, 85, plan.creakMs / 1000, 'sawtooth', 0.07);
    setTimeout(() => tone(120, 55, 0.16, 'square', 0.16), 120);
    // Coin sparkle arpeggio.
    const scale = [1046, 1318, 1568, 2093, 2637, 3136, 2093, 2637, 3136, 4186];
    for (let i = 0; i < plan.coins; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.18, 'triangle', 0.13), 180 + i * 75);
    }
    // Crowd applause: dense claps swelling then tapering.
    for (let i = 0; i < plan.claps; i++) {
      const t = 150 + (plan.durationMs - 300) * Math.pow(Math.random(), 0.8);
      const swell = Math.sin(Math.PI * Math.min(1, t / plan.durationMs));
      noiseBurst(t, 1100 + Math.random() * 1600, 0.10 + 0.16 * swell, 55 + Math.random() * 45);
    }
    // Final cheer chord.
    [523, 659, 784, 1046].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.10), plan.durationMs - 250));
  }

  /*GOLDEN-GATHER-CORE-START*/
  function goldenGatherPlan(qty) {
    const q = Math.max(1, Math.floor(Number(qty) || 1));
    return { notes: q > 1 ? 9 : 6, claps: q > 1 ? 14 : 8, durationMs: q > 1 ? 1200 : 900 };
  }
  /*GOLDEN-GATHER-CORE-END*/
  // Cycle 419: golden gather node (rare daily roll) was toast +
  // floating text only, same reward() blip as a normal gather.
  // Sparkle arpeggio + light applause so the rare moment reads.
  function goldenGatherSound(qty) {
    if (!enabled || isDocumentHidden()) return;
    const plan = goldenGatherPlan(qty);
    const scale = [1318, 1568, 2093, 2637, 3136, 2093, 2637, 3136, 4186];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.13), i * 70);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 120 + (plan.durationMs - 240) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1200 + Math.random() * 1500, 0.08 + 0.1 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 1046, 1318].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.45, 'triangle', 0.09), plan.durationMs - 200));
  }

  /*ROOM-CLEAR-CORE-START*/
  function roomClearPlan(mobCount, floor) {
    const count = Math.max(0, Math.floor(Number(mobCount) || 0));
    const grand = count >= 3 || Math.floor(Number(floor) || 1) >= 10;
    return grand
      ? { notes: 8, claps: 16, durationMs: 1250, grand: true }
      : { notes: 6, claps: 10, durationMs: 950, grand: false };
  }
  /*ROOM-CLEAR-CORE-END*/
  // Cycle 420: room-clear applause. Victory arpeggio + crowd claps,
  // bigger for a 3+ pack or deep floor. No asset; respects
  // enabled/hidden/sfx like the chest/golden celebrations.
  function roomClearSound(mobCount, floor) {
    if (!enabled || isDocumentHidden()) return;
    const plan = roomClearPlan(mobCount, floor);
    const scale = [784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.13), i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 110 + (plan.durationMs - 220) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 784, 1046].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.45, 'triangle', 0.09), plan.durationMs - 200));
  }

  /*LADDER-FOUND-CORE-START*/
  function ladderFoundPlan(nextFloor) {
    const next = Math.floor(Number(nextFloor) || 0);
    const grand = next > 20 || next >= 10;
    return grand
      ? { notes: 8, claps: 16, durationMs: 1250, grand: true }
      : { notes: 6, claps: 10, durationMs: 950, grand: false };
  }
  /*LADDER-FOUND-CORE-END*/
  // Cycle 436: stair-discovery chime. Descending-then-rising
  // arpeggio (going down a floor) + light applause, bigger on
  // deep floors and the conquest exit. No asset; respects
  // enabled/hidden/sfx like other celebrations.
  function ladderFoundSound(nextFloor) {
    if (!enabled || isDocumentHidden()) return;
    const plan = ladderFoundPlan(nextFloor);
    const scale = [1568, 1175, 988, 784, 988, 1175, 1568, 2093];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.2, 'triangle', 0.13), i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 110 + (plan.durationMs - 220) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 988, 1318].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.45, 'triangle', 0.09), plan.durationMs - 200));
  }

  /*UNLOCK-CELEBRATION-CORE-START*/
  function unlockCelebrationPlan(kind, grand) {
    const g = !!grand;
    return g
      ? { notes: 9, claps: 22, durationMs: 1550, grand: true, kind: kind || 'route' }
      : { notes: 7, claps: 14, durationMs: 1150, grand: false, kind: kind || 'route' };
  }
  /*UNLOCK-CELEBRATION-CORE-END*/
  // Cycle 453: permanent-unlock applause (route opening /
  // elevator seal). Departure-bell arpeggio + crowd claps; the
  // elevator variant starts on a ding-like high pair. Bigger for
  // the final route / deepest elevator. No asset; respects
  // enabled/hidden/sfx like other celebrations.
  function unlockCelebrationSound(kind, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = unlockCelebrationPlan(kind, grand);
    const scale = plan.kind === 'elevator'
      ? [1318, 1568, 784, 988, 1175, 1568, 1976, 2349, 3136]
      : [659, 784, 988, 1318, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.13), i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 120 + (plan.durationMs - 240) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 1046, 1318].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*ONBOARDING-COMPLETE-CORE-START*/
  function onboardingCompletePlan() {
    return { notes: 8, claps: 18, durationMs: 1350, grand: true };
  }
  /*ONBOARDING-COMPLETE-CORE-END*/
  // Cycle 421: onboarding completion applause. Warm victory arpeggio
  // + crowd claps for the first word/conversation/kill payoff. No
  // asset; respects enabled/hidden/sfx like other celebrations.
  function onboardingCompleteSound() {
    if (!enabled || isDocumentHidden()) return;
    const plan = onboardingCompletePlan();
    const scale = [523, 659, 784, 1046, 1318, 1568, 2093, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.13), i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 120 + (plan.durationMs - 240) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 784, 1046, 1318].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*REVIEW-SESSION-COMPLETE-CORE-START*/
  function reviewSessionCompletePlan(done, goal, grand) {
    const g = Math.max(0, Math.floor(Number(goal) || 0));
    const isGrand = !!grand || g >= 20;
    return isGrand
      ? { notes: 9, claps: 20, durationMs: 1450, grand: true }
      : { notes: 7, claps: 12, durationMs: 1050, grand: false };
  }
  /*REVIEW-SESSION-COMPLETE-CORE-END*/
  // Cycle 423: review-session completion applause. Bright study
  // arpeggio + crowd claps, bigger when all due cards are cleared
  // or the session was 20 cards. No asset; respects enabled/hidden.
  function reviewSessionCompleteSound(done, goal, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = reviewSessionCompletePlan(done, goal, grand);
    const scale = [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.13), i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 110 + (plan.durationMs - 220) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*WEAPON-FORGED-CORE-START*/
  function weaponForgedPlan(tier) {
    const t = Math.max(0, Math.floor(Number(tier) || 0));
    const grand = t >= 5;
    return grand
      ? { strikes: 5, notes: 9, claps: 22, durationMs: 1550, grand: true }
      : { strikes: 3, notes: 7, claps: 14, durationMs: 1150, grand: false };
  }
  /*WEAPON-FORGED-CORE-END*/
  // Cycle 425: katana forge celebration. Anvil strikes + bright
  // arpeggio + crowd claps, bigger for the T5 legend blade. No
  // asset; respects enabled/hidden/sfx like other celebrations.
  function weaponForgedSound(tier) {
    if (!enabled || isDocumentHidden()) return;
    const plan = weaponForgedPlan(tier);
    for (let i = 0; i < plan.strikes; i++) {
      setTimeout(() => tone(2093 - i * 120, 1568 - i * 90, 0.16, 'square', 0.07), i * 140);
    }
    const scale = [587, 740, 880, 1175, 1480, 1760, 2349, 2960, 3520];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.13), 180 + i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 220 + (plan.durationMs - 320) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [880, 1175, 1480, 1760].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*GEAR-ACQUIRED-CORE-START*/
  function gearAcquiredPlan(tier) {
    const t = Math.max(1, Math.min(4, Math.floor(Number(tier) || 1)));
    const grand = t >= 3;
    return grand
      ? { tier: t, notes: 9, claps: t >= 4 ? 24 : 18, durationMs: t >= 4 ? 1600 : 1400, grand: true }
      : { tier: t, notes: t >= 2 ? 8 : 7, claps: t >= 2 ? 14 : 10, durationMs: t >= 2 ? 1200 : 1050, grand: false };
  }
  /*GEAR-ACQUIRED-CORE-END*/
  // Cycle 426: first-time gear/costume acquisition. Shop-register
  // chime + sparkle arpeggio + crowd applause, scaled by rarity.
  // No asset; respects enabled/hidden/sfx like other celebrations.
  function gearAcquiredSound(tier) {
    if (!enabled || isDocumentHidden()) return;
    const plan = gearAcquiredPlan(tier);
    noiseBurst(0, 2900, 0.16, 45);
    tone(1568, 2093, 0.18, 'triangle', 0.12);
    setTimeout(() => tone(2093, 2637, 0.22, 'triangle', 0.11), 90);
    const scale = [784, 988, 1175, 1568, 1976, 2349, 3136, 3951, 4699];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 170 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 240 + (plan.durationMs - 360) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*ITEM-CRAFTED-CORE-START*/
  function itemCraftedPlan(grand) {
    return grand
      ? { stirs: 5, notes: 9, claps: 20, durationMs: 1500, grand: true }
      : { stirs: 3, notes: 7, claps: 12, durationMs: 1150, grand: false };
  }
  /*ITEM-CRAFTED-CORE-END*/
  // Cycle 427: workshop craft celebration. Mortar taps + bubbling
  // arpeggio + crowd applause, grand for heavy recipes. No asset.
  function itemCraftedSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = itemCraftedPlan(grand);
    for (let i = 0; i < plan.stirs; i++) {
      noiseBurst(i * 110, 900 + i * 160, 0.14, 55);
      setTimeout(() => tone(523 + i * 65, 659 + i * 65, 0.14, 'sine', 0.1), i * 110);
    }
    const scale = [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 240 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 300 + (plan.durationMs - 420) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*MEAL-BUFF-CORE-START*/
  function mealBuffPlan(grand) {
    return grand
      ? { slurps: 4, notes: 9, claps: 20, durationMs: 1500, grand: true }
      : { slurps: 3, notes: 7, claps: 12, durationMs: 1150, grand: false };
  }
  /*MEAL-BUFF-CORE-END*/
  // Cycle 467: meal-buff celebration. Noodle slurps + warm arpeggio
  // + crowd applause, grand for premium meals. No asset.
  function mealBuffSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = mealBuffPlan(grand);
    for (let i = 0; i < plan.slurps; i++) {
      noiseBurst(i * 130, 1600 + i * 300, 0.12, 70);
      setTimeout(() => tone(392 + i * 98, 784 + i * 98, 0.16, 'sine', 0.09), i * 130);
    }
    const scale = [587, 740, 880, 1175, 1480, 1760, 2349, 2960, 3520];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 300 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 360 + (plan.durationMs - 480) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*POSTBOX-LETTER-CORE-START*/
  function postboxLetterPlan(grand) {
    return grand
      ? { rustles: 4, notes: 9, claps: 20, durationMs: 1500, grand: true }
      : { rustles: 3, notes: 7, claps: 12, durationMs: 1150, grand: false };
  }
  /*POSTBOX-LETTER-CORE-END*/
  // Cycle 468: daily postbox letter celebration. Mailbox clank +
  // paper rustles + bright arpeggio + crowd applause, grand when a
  // new postal word completes the set. No asset.
  function postboxLetterSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = postboxLetterPlan(grand);
    tone(1180, 760, 0.12, 'triangle', 0.12);
    setTimeout(() => tone(1760, 1320, 0.16, 'sine', 0.1), 90);
    for (let i = 0; i < plan.rustles; i++) {
      noiseBurst(140 + i * 105, 2400 + i * 350, 0.1, 65);
    }
    const scale = [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 300 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 360 + (plan.durationMs - 480) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*PET-FEED-CORE-START*/
  function petFeedPlan(grand) {
    return grand
      ? { munches: 5, notes: 9, claps: 20, durationMs: 1500, grand: true }
      : { munches: 4, notes: 7, claps: 12, durationMs: 1150, grand: false };
  }
  /*PET-FEED-CORE-END*/
  // Cycle 469: pet-feeding celebration. Happy munches + bright
  // arpeggio + crowd applause, grand for premium snacks. No asset.
  function petFeedSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = petFeedPlan(grand);
    for (let i = 0; i < plan.munches; i++) {
      noiseBurst(i * 120, 900 + i * 220, 0.11, 60);
      setTimeout(() => tone(523 + i * 65, 392 + i * 65, 0.12, 'sine', 0.09), i * 120);
    }
    const scale = [784, 988, 1175, 1568, 1976, 2349, 3136, 3951, 4699];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 320 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 380 + (plan.durationMs - 500) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 1175, 1568, 2349].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*OMIKUJI-DRAW-CORE-START*/
  function omikujiDrawPlan(grand) {
    return grand
      ? { shakes: 5, bells: 6, notes: 9, claps: 20, durationMs: 1600, grand: true }
      : { shakes: 4, bells: 4, notes: 7, claps: 12, durationMs: 1200, grand: false };
  }
  /*OMIKUJI-DRAW-CORE-END*/
  // Cycle 470: omikuji waka-draw celebration. Paper-box shakes +
  // suzu bells + bright arpeggio + crowd applause, grand for
  // collection milestones. No asset.
  function omikujiDrawSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = omikujiDrawPlan(grand);
    for (let i = 0; i < plan.shakes; i++) {
      noiseBurst(i * 110, 1800 + i * 260, 0.1, 55);
    }
    for (let i = 0; i < plan.bells; i++) {
      setTimeout(() => tone(2093 + (i % 3) * 523, 2093 + (i % 3) * 523, 0.34, 'sine', 0.08), 260 + i * 130);
    }
    const scale = [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 340 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 420 + (plan.durationMs - 540) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*EMA-HUNG-CORE-START*/
  function emaHungPlan(grand) {
    return grand
      ? { knocks: 5, bells: 6, notes: 9, claps: 20, durationMs: 1600, grand: true }
      : { knocks: 4, bells: 4, notes: 7, claps: 12, durationMs: 1200, grand: false };
  }
  /*EMA-HUNG-CORE-END*/
  // Cycle 471: ema wish-hanging celebration. Wooden plaque knocks +
  // suzu bells + bright arpeggio + crowd applause, grand for rack
  // milestones. No asset.
  function emaHungSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = emaHungPlan(grand);
    for (let i = 0; i < plan.knocks; i++) {
      noiseBurst(i * 120, 700 + i * 140, 0.12, 45);
      setTimeout(() => tone(392 + i * 49, 330 + i * 49, 0.14, 'triangle', 0.1), i * 120);
    }
    for (let i = 0; i < plan.bells; i++) {
      setTimeout(() => tone(2093 + (i % 3) * 523, 2093 + (i % 3) * 523, 0.34, 'sine', 0.08), 300 + i * 130);
    }
    const scale = [587, 740, 880, 1175, 1480, 1760, 2349, 2960, 3520];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 380 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 460 + (plan.durationMs - 580) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*CODEX-QUIZ-CORE-START*/
  function codexQuizPlan(grand) {
    return grand
      ? { pages: 5, notes: 9, claps: 22, durationMs: 1700, grand: true }
      : { pages: 3, notes: 7, claps: 13, durationMs: 1250, grand: false };
  }
  /*CODEX-QUIZ-CORE-END*/
  // Cycle 474: codex quiz completion. Page flips + rising
  // arpeggio + crowd applause. No asset.
  function codexQuizSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = codexQuizPlan(grand);
    for (let i = 0; i < plan.pages; i++) {
      noiseBurst(i * 130, 1800 + i * 260, 0.07, 70);
    }
    const scale = [587, 740, 880, 1175, 1480, 1760, 2349, 2960, 3520];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 280 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 480 + (plan.durationMs - 600) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*SILHOUETTE-DISCOVERY-CORE-START*/
  function silhouetteDiscoveryPlan(grand) {
    return grand
      ? { chimes: 6, notes: 9, claps: 22, durationMs: 1700, grand: true }
      : { chimes: 4, notes: 7, claps: 12, durationMs: 1250, grand: false };
  }
  /*SILHOUETTE-DISCOVERY-CORE-END*/
  // Cycle 475: silhouette word discovery. Magnifier chimes +
  // rising arpeggio + crowd applause. No asset.
  function silhouetteDiscoverySound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = silhouetteDiscoveryPlan(grand);
    for (let i = 0; i < plan.chimes; i++) {
      setTimeout(() => tone(1568 + i * 262, 2093 + i * 262, 0.24, 'sine', 0.09), i * 110);
    }
    const scale = [659, 784, 988, 1175, 1568, 1976, 2349, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 300 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 500 + (plan.durationMs - 620) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*DECK-MILESTONE-CORE-START*/
  function deckMilestonePlan(grand) {
    return grand
      ? { shuffles: 6, notes: 9, claps: 24, durationMs: 1800, grand: true }
      : { shuffles: 4, notes: 7, claps: 14, durationMs: 1350, grand: false };
  }
  /*DECK-MILESTONE-CORE-END*/
  // Cycle 476: deck collection milestone (every 25th word).
  // Card-shuffle rustles + rising arpeggio + crowd applause.
  function deckMilestoneSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = deckMilestonePlan(grand);
    for (let i = 0; i < plan.shuffles; i++) {
      noiseBurst(i * 90, 2400 + Math.random() * 1200, 0.06, 35 + Math.random() * 25);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 280 + i * 85);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 520 + (plan.durationMs - 640) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*DIARY-COMPLETE-CORE-START*/
  function diaryCompletePlan(grand, perfect) {
    if (grand) return { scratches: 6, notes: 9, claps: 24, durationMs: 1800, grand: true };
    if (perfect) return { scratches: 5, notes: 8, claps: 18, durationMs: 1550, grand: false };
    return { scratches: 4, notes: 7, claps: 14, durationMs: 1350, grand: false };
  }
  /*DIARY-COMPLETE-CORE-END*/
  // Cycle 477: first diary completion. Pencil scratches + page
  // rustle + rising arpeggio + crowd applause.
  function diaryCompleteSound(grand, perfect) {
    if (!enabled || isDocumentHidden()) return;
    const plan = diaryCompletePlan(grand, perfect);
    for (let i = 0; i < plan.scratches; i++) {
      noiseBurst(i * 80, 3200 + Math.random() * 1400, 0.05, 28 + Math.random() * 22);
    }
    noiseBurst(420, 1800, 0.12, 45);
    const scale = [587, 740, 880, 1175, 1479, 1760, 2349, 2960, 3520];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 300 + i * 85);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 540 + (plan.durationMs - 660) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*BEGINNER-TRACK-COMPLETE-CORE-START*/
  function beginnerTrackCompletePlan() {
    return { pages: 5, bells: 5, notes: 9, claps: 24, durationMs: 1800, grand: true };
  }
  /*BEGINNER-TRACK-COMPLETE-CORE-END*/
  // Cycle 478: finishing the 40-word beginner curriculum. Five
  // page flips / stage bells (one per curriculum stage), rising
  // arpeggio and crowd applause. No asset.
  function beginnerTrackCompleteSound() {
    if (!enabled || isDocumentHidden()) return;
    const plan = beginnerTrackCompletePlan();
    for (let i = 0; i < plan.pages; i++) {
      noiseBurst(i * 110, 1900 + i * 260, 0.09, 42 + i * 5);
      setTimeout(() => tone(784 + i * 196, 790 + i * 198, 0.34, 'sine', 0.12), i * 110);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11), 560 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 760 + (plan.durationMs - 900) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*VENDING-WORDS-COMPLETE-CORE-START*/
  function vendingWordsCompletePlan(total) {
    const all = Math.max(0, Math.floor(Number(total) || 0));
    return { coins: Math.min(8, all), notes: 8, claps: 20, durationMs: 1600, grand: all >= 8 };
  }
  /*VENDING-WORDS-COMPLETE-CORE-END*/
  // Cycle 479: completing the street-vending word set. Coin clinks
  // (one per word), a can-drop thud, rising arpeggio and crowd
  // applause. No asset.
  function vendingWordsCompleteSound(total) {
    if (!enabled || isDocumentHidden()) return;
    const plan = vendingWordsCompletePlan(total);
    for (let i = 0; i < plan.coins; i++) {
      setTimeout(() => tone(2093 + i * 180, 2100 + i * 182, 0.12, 'sine', 0.1), i * 70);
      noiseBurst(i * 70, 2600 + i * 220, 0.05, 55);
    }
    setTimeout(() => tone(140, 90, 0.22, 'sine', 0.16), plan.coins * 70 + 60);
    const scale = [659, 784, 988, 1175, 1319, 1568, 1976, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.2, 'triangle', 0.11), 700 + i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 820 + (plan.durationMs - 950) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [659, 988, 1319, 1976].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.46, 'triangle', 0.09), plan.durationMs - 200));
  }

  /*TIME-WORD-DISCOVERY-CORE-START*/
  function timeWordDiscoveryPlan(key) {
    const grand = key === 'christmas';
    const known = ['day', 'sunset', 'night', 'rain', 'snow', 'christmas'].includes(key);
    return {
      known, grand,
      chimes: grand ? 8 : 5,
      notes: grand ? 9 : 7,
      claps: grand ? 20 : 12,
      durationMs: grand ? 1600 : 1200
    };
  }
  /*TIME-WORD-DISCOVERY-CORE-END*/
  // Cycle 480: first time/weather/season word registration. Sky
  // wind-chime sparkles (rain drops / snow bells / jingle bells by
  // pitch), rising arpeggio and crowd applause. No asset.
  function timeWordDiscoverySound(key) {
    if (!enabled || isDocumentHidden()) return;
    const plan = timeWordDiscoveryPlan(key);
    if (!plan.known) return;
    const base = key === 'night' ? 880 : key === 'rain' ? 1175
      : key === 'snow' ? 1568 : key === 'christmas' ? 1319 : 1047;
    for (let i = 0; i < plan.chimes; i++) {
      setTimeout(() => tone(base * (1 + i * 0.16), base * (1.02 + i * 0.16),
        0.24, 'sine', 0.1), i * 80);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02,
        0.22, 'triangle', 0.11), 320 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 520 + (plan.durationMs - 640) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*SOCIAL-MOMENT-CORE-START*/
  function socialMomentPlan(kind) {
    const known = ['board-post', 'board-answer', 'board-accept',
      'diary-share', 'diary-comment'].includes(kind);
    return { known, pops: 3, notes: 7, claps: 12, durationMs: 1200 };
  }
  /*SOCIAL-MOMENT-CORE-END*/
  // Cycle 481: social contribution (board post/answer/accept, diary
  // share/comment). Message-send pops, rising arpeggio, crowd applause.
  function socialMomentSound(kind) {
    if (!enabled || isDocumentHidden()) return;
    const plan = socialMomentPlan(kind);
    if (!plan.known) return;
    const base = kind === 'board-accept' ? 1047
      : kind === 'diary-share' ? 1175 : kind === 'board-answer' ? 988 : 880;
    for (let i = 0; i < plan.pops; i++) {
      setTimeout(() => tone(base * (1 + i * 0.22), base * (1.04 + i * 0.22),
        0.16, 'sine', 0.12), i * 110);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        320 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 520 + (plan.durationMs - 640) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*QUEST-ACCEPT-CORE-START*/
  function questAcceptPlan(chain, grand) {
    const known = chain === 'main' || chain === 'side';
    return grand
      ? { known, stamps: 3, notes: 8, claps: 20, durationMs: 1500 }
      : { known, stamps: 2, notes: 6, claps: 12, durationMs: 1200 };
  }
  /*QUEST-ACCEPT-CORE-END*/
  // Cycle 482: quest accept. Scroll-stamp thumps, rising arpeggio,
  // crowd applause; main (grand) is larger.
  function questAcceptSound(chain, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = questAcceptPlan(chain, grand);
    if (!plan.known) return;
    for (let i = 0; i < plan.stamps; i++) {
      setTimeout(() => tone(180 + i * 40, 90, 0.18, 'sine', 0.16), i * 140);
      noiseBurst(i * 140, 700, 0.1, 70);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        300 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 500 + (plan.durationMs - 620) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*STAMP-RALLY-CORE-START*/
  function stampRallyPlan(complete, milestone, first) {
    if (complete) return { known: true, shutters: 3, notes: 8, claps: 26, durationMs: 1700 };
    if (milestone) return { known: true, shutters: 2, notes: 7, claps: 18, durationMs: 1450 };
    if (first) return { known: true, shutters: 2, notes: 6, claps: 12, durationMs: 1250 };
    return { known: true, shutters: 1, notes: 3, claps: 0, durationMs: 700 };
  }
  /*STAMP-RALLY-CORE-END*/
  // Cycle 483: landmark stamp rally. Camera-shutter clicks, rising
  // arpeggio, crowd applause; completing the rally is grand, daily
  // revisits stay a single shutter + short chime (no applause).
  function stampRallySound(complete, milestone, first) {
    if (!enabled || isDocumentHidden()) return;
    const plan = stampRallyPlan(complete, milestone, first);
    for (let i = 0; i < plan.shutters; i++) {
      noiseBurst(i * 160, 2600, 0.12, 30);
      noiseBurst(i * 160 + 70, 1800, 0.09, 40);
    }
    const scale = [587, 740, 880, 1175, 1479, 1760, 2349, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        260 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 460 + (plan.durationMs - 580) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    if (plan.claps) [587, 880, 1175, 1760].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*LEGACY-MOMENT-CORE-START*/
  function legacyMomentPlan(kind, grand) {
    const known = kind === 'regular' || kind === 'purification';
    return grand
      ? { known, strikes: 5, notes: 9, claps: 26, durationMs: 1750, grand: true }
      : { known, strikes: 3, notes: 7, claps: 14, durationMs: 1300, grand: false };
  }
  /*LEGACY-MOMENT-CORE-END*/
  // Cycle 485: regular-customer / purification-tier celebration.
  // Regular = shop bell + coin sparkle; purification = suzu bell +
  // cleansing chime. Rising arpeggio + crowd applause. No asset.
  function legacyMomentSound(kind, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = legacyMomentPlan(kind, grand);
    if (!plan.known) return;
    for (let i = 0; i < plan.strikes; i++) {
      if (kind === 'regular') {
        setTimeout(() => tone(1568 + i * 130, 1568 + i * 150,
          0.3, 'sine', 0.11), i * 125);
        noiseBurst(i * 125 + 35, 3600, 0.07, 30);
      } else {
        setTimeout(() => tone(2093 - i * 90, 2093 - i * 70,
          0.34, 'sine', 0.1), i * 125);
        noiseBurst(i * 125 + 45, 2900, 0.08, 38);
      }
    }
    const scale = kind === 'regular'
      ? [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136]
      : [587, 740, 880, 1175, 1479, 1760, 2349, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        330 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 500 + (plan.durationMs - 620) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*LEGACY-TRIO-CORE-START*/
  function legacyTrioPlan(kind, grand) {
    const known = kind === 'achievement' || kind === 'daily' || kind === 'dex';
    return grand
      ? { known, strikes: 5, notes: 9, claps: 26, durationMs: 1750, grand: true }
      : { known, strikes: 3, notes: 7, claps: 14, durationMs: 1300, grand: false };
  }
  /*LEGACY-TRIO-CORE-END*/
  // Cycle 486: achievement / daily-words / monster-dex celebration.
  // Achievement = trophy fanfare strikes; daily = page chime;
  // dex = discovery ping. Rising arpeggio + crowd applause.
  function legacyTrioSound(kind, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = legacyTrioPlan(kind, grand);
    if (!plan.known) return;
    const base = kind === 'achievement' ? 784 : (kind === 'daily' ? 1047 : 1319);
    for (let i = 0; i < plan.strikes; i++) {
      setTimeout(() => tone(base + i * 98, base + i * 110,
        0.3, 'triangle', 0.11), i * 125);
      noiseBurst(i * 125 + 35, kind === 'dex' ? 3400 : 2600, 0.07, 32);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        330 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 500 + (plan.durationMs - 620) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*META-PURCHASE-CORE-START*/
  function metaPurchasePlan(kind, grand) {
    const known = kind === 'freeze' || kind === 'offering';
    return grand
      ? { known, strikes: 4, notes: 8, claps: 22, durationMs: 1600 }
      : { known, strikes: 3, notes: 6, claps: 12, durationMs: 1250 };
  }
  /*META-PURCHASE-CORE-END*/
  // Cycle 484: meta purchase. Offering = coin drops + suzu bell;
  // freeze = ice chimes. Rising arpeggio + crowd applause; grand
  // (tier-up / freeze stock milestone) is larger. No asset.
  function metaPurchaseSound(kind, grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = metaPurchasePlan(kind, grand);
    if (!plan.known) return;
    for (let i = 0; i < plan.strikes; i++) {
      if (kind === 'offering') {
        noiseBurst(i * 130, 3200, 0.1, 35);
        setTimeout(() => tone(2093, 2093 * 1.01, 0.32, 'sine', 0.1), i * 130 + 45);
      } else {
        setTimeout(() => tone(1568 - i * 180, 1568 - i * 150,
          0.28, 'sine', 0.11), i * 130);
      }
    }
    const scale = kind === 'offering'
      ? [587, 740, 880, 1175, 1479, 1760, 2349, 2637]
      : [523, 659, 784, 1047, 1319, 1568, 2093, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i], scale[i] * 1.02, 0.22, 'triangle', 0.11),
        340 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 520 + (plan.durationMs - 640) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550,
        0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [587, 880, 1175, 1760].forEach((f) => setTimeout(
      () => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*CONSUMABLE-USE-CORE-START*/
  function consumableUsePlan(grand) {
    return grand
      ? { gulps: 5, notes: 9, claps: 20, durationMs: 1600, grand: true }
      : { gulps: 3, notes: 7, claps: 12, durationMs: 1200, grand: false };
  }
  /*CONSUMABLE-USE-CORE-END*/
  // Cycle 473: consumable use. Gulp bubbles + rising arpeggio +
  // crowd applause. No asset.
  function consumableUseSound(grand, buff) {
    if (!enabled || isDocumentHidden()) return;
    const plan = consumableUsePlan(grand);
    for (let i = 0; i < plan.gulps; i++) {
      setTimeout(() => tone(buff ? 392 + i * 98 : 330 + i * 82,
        buff ? 587 + i * 98 : 494 + i * 82, 0.16, 'sine', 0.13), i * 110);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 260 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 460 + (plan.durationMs - 580) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*REST-CELEBRATION-CORE-START*/
  function restCelebrationPlan(grand) {
    return grand
      ? { crackles: 14, notes: 9, claps: 20, durationMs: 1600, grand: true }
      : { crackles: 9, notes: 7, claps: 12, durationMs: 1200, grand: false };
  }
  /*REST-CELEBRATION-CORE-END*/
  // Cycle 472: rest celebration. Fire crackle (or spring droplets)
  // + warm arpeggio + crowd applause. No asset.
  function restCelebrationSound(grand, campfire) {
    if (!enabled || isDocumentHidden()) return;
    const plan = restCelebrationPlan(grand);
    for (let i = 0; i < plan.crackles; i++) {
      const t = Math.random() * plan.durationMs * 0.7;
      noiseBurst(t, campfire ? 300 + Math.random() * 500 : 1400 + Math.random() * 900,
        0.05 + Math.random() * 0.06, 30 + Math.random() * 30);
    }
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.22, 'triangle', 0.11), 200 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 420 + (plan.durationMs - 540) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [523, 784, 1047, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.48, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*ARENA-CLEAR-CORE-START*/
  function arenaClearPlan(grand) {
    return grand
      ? { notes: 10, claps: 28, durationMs: 1800, grand: true }
      : { notes: 8, claps: 18, durationMs: 1400, grand: false };
  }
  /*ARENA-CLEAR-CORE-END*/
  // Cycle 428: arena clear fanfare. Horn-like rising call +
  // sparkle arpeggio + crowd applause. No asset.
  function arenaClearSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = arenaClearPlan(grand);
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.3, 'sawtooth', 0.07), i * 130);
    });
    const scale = [784, 988, 1175, 1568, 1976, 2349, 3136, 3951, 4699, 6272];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 520 + i * 72);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 560 + (plan.durationMs - 680) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1550, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 1047, 1319, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.52, 'triangle', 0.09), plan.durationMs - 240));
  }

  /*BOSS-DEFEAT-CORE-START*/
  function bossDefeatPlan(grand, repeat) {
    if (repeat) return { notes: 6, claps: 8, durationMs: 950, grand: false, repeat: true };
    return grand
      ? { notes: 11, claps: 32, durationMs: 1950, grand: true, repeat: false }
      : { notes: 9, claps: 20, durationMs: 1500, grand: false, repeat: false };
  }
  /*BOSS-DEFEAT-CORE-END*/
  // Cycle 429: dungeon boss victory fanfare. Low victory call,
  // rising sparkle arpeggio and crowd applause; final bosses are
  // biggest and same-day repeats are deliberately restrained.
  function bossDefeatSound(grand, repeat) {
    if (!enabled || isDocumentHidden()) return;
    const plan = bossDefeatPlan(grand, repeat);
    [392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.34, 'sawtooth', 0.07), i * 140);
    });
    const scale = [659, 784, 988, 1175, 1319, 1568, 1976, 2349, 2637, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 560 + i * 70);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 600 + (plan.durationMs - 720) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 988, 1175, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.55, 'triangle', 0.09), plan.durationMs - 240));
  }

  /*SEAL-PURGE-CORE-START*/
  function sealPurgePlan(grand, repeat) {
    if (repeat) return { notes: 6, claps: 8, durationMs: 950, grand: false, repeat: true };
    return grand
      ? { notes: 11, claps: 30, durationMs: 1900, grand: true, repeat: false }
      : { notes: 9, claps: 20, durationMs: 1500, grand: false, repeat: false };
  }
  /*SEAL-PURGE-CORE-END*/
  // Cycle 438: seal purge fanfare. Bright purification call, rising
  // arpeggio and crowd applause; repeats are restrained.
  function sealPurgeSound(grand, repeat) {
    if (!enabled || isDocumentHidden()) return;
    const plan = sealPurgePlan(grand, repeat);
    [659, 784, 988, 1319].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.32, 'triangle', 0.09), i * 125);
    });
    const scale = [784, 988, 1175, 1319, 1568, 1976, 2349, 2637, 3136, 3951, 4699];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 520 + i * 68);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 560 + (plan.durationMs - 680) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [988, 1319, 1568, 1976].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.54, 'triangle', 0.09), plan.durationMs - 240));
  }

  /*BOSS-PARRY-CORE-START*/
  function bossParryPlan(perfect, decayed) {
    if (decayed) return { notes: 5, claps: 6, durationMs: 850, perfect: !!perfect, decayed: true };
    return perfect
      ? { notes: 10, claps: 24, durationMs: 1650, perfect: true, decayed: false }
      : { notes: 8, claps: 14, durationMs: 1250, perfect: false, decayed: false };
  }
  /*BOSS-PARRY-CORE-END*/
  // Cycle 439: boss parry fanfare. A bright steel-like call, rising
  // arpeggio and crowd applause; perfect parries are biggest and
  // decayed repeats are deliberately restrained.
  function bossParrySound(perfect, decayed) {
    if (!enabled || isDocumentHidden()) return;
    const plan = bossParryPlan(perfect, decayed);
    [784, 988, 1319, 1568].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.28, 'triangle', 0.1), i * 105);
    });
    const scale = [988, 1175, 1319, 1568, 1976, 2349, 2637, 3136, 3951, 4699];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.18, 'triangle', 0.12), 430 + i * 62);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 470 + (plan.durationMs - 610) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [1319, 1568, 1976, 2349].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*COMBO-MILESTONE-CORE-START*/
  function comboMilestonePlan(milestone) {
    const m = Math.floor(Number(milestone) || 0);
    if (m >= 50) return { notes: 10, claps: 26, durationMs: 1700, milestone: m, grand: true };
    if (m >= 30) return { notes: 9, claps: 20, durationMs: 1500, milestone: m, grand: true };
    if (m >= 20) return { notes: 8, claps: 14, durationMs: 1300, milestone: m, grand: false };
    return { notes: 7, claps: 10, durationMs: 1150, milestone: m, grand: false };
  }
  /*COMBO-MILESTONE-CORE-END*/
  // Cycle 440: combo milestone fanfare — rising arpeggio + applause,
  // bigger at 30/50+ combo.
  function comboMilestoneSound(milestone) {
    if (!enabled || isDocumentHidden()) return;
    const plan = comboMilestonePlan(milestone);
    [659, 880, 1109, 1319].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.26, 'triangle', 0.1), i * 95);
    });
    const scale = [880, 1109, 1319, 1568, 1760, 2093, 2637, 3136, 3520, 4186];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.18, 'triangle', 0.12), 400 + i * 60);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 440 + (plan.durationMs - 580) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [1319, 1568, 2093, 2637].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }


  /*PET-BOND-CORE-START*/
  function petBondPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv >= 6) return { notes: 10, claps: 28, durationMs: 1750, level: lv, grand: true };
    if (lv >= 5) return { notes: 9, claps: 20, durationMs: 1500, level: lv, grand: true };
    return { notes: 7 + Math.max(0, lv - 2), claps: 10 + Math.max(0, lv - 2) * 3, durationMs: 1150 + Math.max(0, lv - 2) * 100, level: lv, grand: false };
  }
  /*PET-BOND-CORE-END*/
  // Cycle 441: pet-bond fanfare — warm rising arpeggio + applause,
  // biggest at max Lv.6.
  function petBondSound(level) {
    if (!enabled || isDocumentHidden()) return;
    const plan = petBondPlan(level);
    [659, 784, 988, 1319].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.3, 'triangle', 0.1), i * 105);
    });
    const scale = [784, 988, 1175, 1319, 1568, 1976, 2349, 2637, 3136, 3951];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 430 + i * 65);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 470 + (plan.durationMs - 610) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [1319, 1568, 1976, 2637].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.52, 'triangle', 0.09), plan.durationMs - 230));
  }

  /*PLAYER-LEVELUP-CORE-START*/
  function playerLevelUpPlan(level) {
    const lv = Math.floor(Number(level) || 0);
    if (lv % 10 === 0 && lv >= 10) return { notes: 11, claps: 30, durationMs: 1850, level: lv, grand: true };
    if (lv % 5 === 0 && lv >= 5) return { notes: 9, claps: 20, durationMs: 1550, level: lv, grand: true };
    return { notes: 8, claps: 12, durationMs: 1300, level: lv, grand: false };
  }
  /*PLAYER-LEVELUP-CORE-END*/
  // Cycle 442: player level-up fanfare — rising arpeggio + applause,
  // grandest every 10th level.
  function playerLevelUpSound(level) {
    if (!enabled || isDocumentHidden()) return;
    const plan = playerLevelUpPlan(level);
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => tone(f, f * 1.01, 0.32, 'triangle', 0.11), i * 100);
    });
    const scale = [784, 988, 1175, 1319, 1568, 1976, 2349, 2637, 3136, 3951, 4186];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 420 + i * 62);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 460 + (plan.durationMs - 600) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1150 + Math.random() * 1600, 0.08 + 0.11 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [1047, 1319, 1568, 2093].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.55, 'triangle', 0.1), plan.durationMs - 240));
  }

  /*QUEST-PROGRESS-CORE-START*/
  function questProgressPlan(delivery) {
    return delivery
      ? { notes: 8, claps: 16, durationMs: 1300, delivery: true }
      : { notes: 6, claps: 8, durationMs: 950, delivery: false };
  }
  /*QUEST-PROGRESS-CORE-END*/
  // Cycle 430: quest-progress chime. A bright discovery arpeggio with
  // light applause; delivery adds a parcel thump and more claps.
  function questProgressSound(delivery) {
    if (!enabled || isDocumentHidden()) return;
    const plan = questProgressPlan(delivery);
    if (delivery) tone(196, 147, 0.22, 'sine', 0.16);
    const scale = [784, 988, 1175, 1319, 1568, 1976, 2349, 2637];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.2, 'triangle', 0.12), 80 + i * 75);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 260 + (plan.durationMs - 420) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.07 + 0.1 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [988, 1319, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 220));
  }

  /*LEVEL-TEST-COMPLETE-CORE-START*/
  function levelTestCompletePlan(grand) {
    return grand
      ? { notes: 10, claps: 22, durationMs: 1600, grand: true }
      : { notes: 7, claps: 12, durationMs: 1150, grand: false };
  }
  /*LEVEL-TEST-COMPLETE-CORE-END*/
  // Cycle 431: level-test completion fanfare. A rising diagnostic
  // arpeggio with applause; the N2 band gets more notes and claps.
  function levelTestCompleteSound(grand) {
    if (!enabled || isDocumentHidden()) return;
    const plan = levelTestCompletePlan(grand);
    const scale = [523, 659, 784, 1047, 1319, 1568, 2093, 2637, 3136, 4186];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.24, 'triangle', 0.12), 60 + i * 85);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 300 + (plan.durationMs - 480) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.07 + 0.1 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [1047, 1319, 1568].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.55, 'triangle', 0.09), plan.durationMs - 240));
  }

  /*STREAK-PROTECTION-CORE-START*/
  function streakProtectionPlan(repair) {
    return repair
      ? { notes: 9, claps: 18, durationMs: 1450, repair: true }
      : { notes: 6, claps: 8, durationMs: 1000, repair: false };
  }
  /*STREAK-PROTECTION-CORE-END*/
  // Cycle 432: streak-protection sound. Repair reignites with a
  // warm rising arpeggio and applause; freeze use is a shorter
  // ice-blue chime with light applause. Synthesized, no asset.
  function streakProtectionSound(repair) {
    if (!enabled || isDocumentHidden()) return;
    const plan = streakProtectionPlan(repair);
    const scale = repair
      ? [392, 523, 659, 784, 1047, 1319, 1568, 2093, 2637]
      : [1047, 1319, 1568, 2093, 2637, 3136];
    for (let i = 0; i < plan.notes; i++) {
      setTimeout(() => tone(scale[i % scale.length], scale[i % scale.length] * 1.02, 0.24, 'triangle', 0.12), 60 + i * 80);
    }
    for (let i = 0; i < plan.claps; i++) {
      const t = 280 + (plan.durationMs - 440) * Math.pow(Math.random(), 0.8);
      noiseBurst(t, 1100 + Math.random() * 1600, 0.07 + 0.1 * Math.sin(Math.PI * t / plan.durationMs), 50 + Math.random() * 40);
    }
    [784, 1047, 1319].forEach((f) => setTimeout(() => tone(f, f * 1.01, 0.5, 'triangle', 0.09), plan.durationMs - 230));
  }

  window.KotobaSound = {
    isEnabled: () => enabled,
    getVolumes: () => ({ bgm: bgmVol, sfx: sfxVol }),
    getVoiceRate: () => voiceRate,
    setVoiceRate: (v) => {
      voiceRate = normalizeVoiceRate(v);
      saveVolumes();
      if (activeAudio) {
        try { activeAudio.playbackRate = voiceRate; activeAudio.preservesPitch = true; } catch (e) {}
      }
      return voiceRate;
    },
    _normalizeVoiceRate: normalizeVoiceRate,
    setVolumes: (bgm, sfx) => {
      if (Number.isFinite(bgm)) bgmVol = Math.max(0, Math.min(1, bgm));
      if (Number.isFinite(sfx)) sfxVol = Math.max(0, Math.min(1, sfx));
      saveVolumes();
      if (sfxGain) sfxGain.gain.value = sfxVol;
      applyMusicLevel(0.25);
      return { bgm: bgmVol, sfx: sfxVol };
    },
    toggle: () => {
      enabled = !enabled;
      try { localStorage.setItem('kotoba_sound_on', enabled ? '1' : '0'); } catch (e) {}
      if (!enabled) { stopVoice(); applyMusicLevel(0.2); const rw = rainWanted; setRain(false); rainWanted = rw; }
      else { ensureCtx(); startMusic(); if (rainWanted) setRain(true); } // startMusic also covers musicOn=false (muted at first gesture)
      return enabled;
    },
    startMusic,
    setRain,
    setMood,
    getMood: () => pendingMood || mood,
    isMusicOn: () => musicOn,
    _voiceVisibility: voiceVisibilityDecision,
    _audioContextRecovery: audioContextRecoveryDecision,
    _voiceWatchdogMs: voiceWatchdogMs,
    _voiceWatchdogAction: voiceWatchdogAction,
    _bgmScheduleDecision: bgmScheduleDecision,
    _sfxToneDecision: sfxToneDecision,
    _chestApplausePlan: chestApplausePlan,
    chestOpen: chestOpenSound,
    _goldenGatherPlan: goldenGatherPlan,
    goldenGather: goldenGatherSound,
    _roomClearPlan: roomClearPlan,
    roomClear: roomClearSound,
    _ladderFoundPlan: ladderFoundPlan,
    ladderFound: ladderFoundSound,
    _unlockCelebrationPlan: unlockCelebrationPlan,
    unlockCelebration: unlockCelebrationSound,
    _onboardingCompletePlan: onboardingCompletePlan,
    onboardingComplete: onboardingCompleteSound,
    _reviewSessionCompletePlan: reviewSessionCompletePlan,
    reviewSessionComplete: reviewSessionCompleteSound,
    _weaponForgedPlan: weaponForgedPlan,
    weaponForged: weaponForgedSound,
    _gearAcquiredPlan: gearAcquiredPlan,
    gearAcquired: gearAcquiredSound,
    _itemCraftedPlan: itemCraftedPlan,
    itemCrafted: itemCraftedSound,
    _mealBuffPlan: mealBuffPlan,
    mealBuff: mealBuffSound,
    _postboxLetterPlan: postboxLetterPlan,
    postboxLetter: postboxLetterSound,
    _petFeedPlan: petFeedPlan,
    petFeed: petFeedSound,
    _omikujiDrawPlan: omikujiDrawPlan,
    omikujiDraw: omikujiDrawSound,
    _emaHungPlan: emaHungPlan,
    emaHung: emaHungSound,
    _restCelebrationPlan: restCelebrationPlan,
    _codexQuizPlan: codexQuizPlan,
    codexQuiz: codexQuizSound,
    _silhouetteDiscoveryPlan: silhouetteDiscoveryPlan,
    silhouetteDiscovery: silhouetteDiscoverySound,
    _deckMilestonePlan: deckMilestonePlan,
    deckMilestone: deckMilestoneSound,
    _diaryCompletePlan: diaryCompletePlan,
    diaryComplete: diaryCompleteSound,
    _beginnerTrackCompletePlan: beginnerTrackCompletePlan,
    beginnerTrackComplete: beginnerTrackCompleteSound,
    _vendingWordsCompletePlan: vendingWordsCompletePlan,
    _timeWordDiscoveryPlan: timeWordDiscoveryPlan,
    vendingWordsComplete: vendingWordsCompleteSound,
    timeWordDiscovery: timeWordDiscoverySound,
    _socialMomentPlan: socialMomentPlan,
    socialMoment: socialMomentSound,
    _questAcceptPlan: questAcceptPlan,
    questAccept: questAcceptSound,
    _stampRallyPlan: stampRallyPlan,
    stampRally: stampRallySound,
    _legacyMomentPlan: legacyMomentPlan,
    legacyMoment: legacyMomentSound,
    _legacyTrioPlan: legacyTrioPlan,
    legacyTrio: legacyTrioSound,
    _metaPurchasePlan: metaPurchasePlan,
    metaPurchase: metaPurchaseSound,
    _consumableUsePlan: consumableUsePlan,
    consumableUse: consumableUseSound,
    restCelebration: restCelebrationSound,
    _arenaClearPlan: arenaClearPlan,
    arenaClear: arenaClearSound,
    _bossDefeatPlan: bossDefeatPlan,
    bossDefeat: bossDefeatSound,
    _sealPurgePlan: sealPurgePlan,
    sealPurge: sealPurgeSound,
    _bossParryPlan: bossParryPlan,
    bossParry: bossParrySound,
    _comboMilestonePlan: comboMilestonePlan,
    comboMilestone: comboMilestoneSound,
    _petBondPlan: petBondPlan,
    petBond: petBondSound,
    _playerLevelUpPlan: playerLevelUpPlan,
    playerLevelUp: playerLevelUpSound,
    _questProgressPlan: questProgressPlan,
    questProgress: questProgressSound,
    _levelTestCompletePlan: levelTestCompletePlan,
    levelTestComplete: levelTestCompleteSound,
    _streakProtectionPlan: streakProtectionPlan,
    streakProtection: streakProtectionSound,
    _audioCtxState: () => (ctx ? ctx.state : 'none'),
    _recoverAudioContext: recoverAudioContext,
    _voiceState: () => ({ pausedByVisibility: voicePausedByVisibility,
      hasPending: !!pendingVoiceStart, hasActiveAudio: !!activeAudio }),
    slash: (step) => tone(500 + (step || 0) * 110, 140 + (step || 0) * 60, 0.11, 'sawtooth', 0.12),
    // General hit thud; pitch climbs with combo step so a 3-hit string
    // sounds like a rising phrase. Small random jitter avoids fatigue.
    hitImpact: (step, heavy) => {
      const j = 0.94 + Math.random() * 0.12;
      const base = (heavy ? 150 : 185) + (step || 0) * 42;
      tone(base * j, 58, heavy ? 0.15 : 0.1, 'square', heavy ? 0.17 : 0.13);
      tone((660 + (step || 0) * 170) * j, 320, 0.07, 'triangle', 0.07);
    },
    // Word-collect pentatonic ladder: consecutive pickups climb the scale.
    collect: (n) => {
      const scale = [523, 587, 659, 784, 880, 1046, 1175, 1318];
      const f = scale[Math.min(scale.length - 1, Math.max(0, n || 0))];
      tone(f, f * 1.01, 0.16, 'sine', 0.13);
      setTimeout(() => tone(f * 1.5, f * 1.52, 0.14, 'triangle', 0.08), 55);
    },
    golden: () => {
      [880, 1175, 1568, 2093].forEach((f, i) => setTimeout(() => tone(f, f * 1.02, 0.16, 'triangle', 0.12), i * 70));
    },
    // Kotodama wisp (cycle 9): airy descending-then-rising sine shimmer,
    // distinct from the golden mob's bright ascending arpeggio.
    wisp: () => {
      [1568, 1318, 1760, 2349].forEach((f, i) => setTimeout(() => tone(f, f * 1.06, 0.22, 'sine', 0.11), i * 90));
    },
    dash: () => tone(240, 820, 0.12, 'triangle', 0.11),
    kanjiBreak: () => {
      tone(587, 880, 0.14, 'triangle', 0.16);
      setTimeout(() => tone(880, 1320, 0.18, 'sine', 0.15), 60);
    },
    shatter: () => {
      tone(190, 55, 0.16, 'square', 0.14);
      setTimeout(() => tone(640, 220, 0.09, 'sawtooth', 0.09), 30);
    },
    parryOk: () => {
      tone(660, 1320, 0.22, 'triangle', 0.18);
      setTimeout(() => tone(990, 1760, 0.25, 'sine', 0.14), 80);
    },
    levelUp: () => {
      [523, 659, 784, 1046].forEach((f, i) => {
        setTimeout(() => tone(f, f * 1.04, 0.18, 'triangle', 0.14), i * 85);
      });
    },
    reward: () => {
      tone(740, 987, 0.12, 'sine', 0.11);
      setTimeout(() => tone(987, 1480, 0.18, 'triangle', 0.12), 70);
    },
    shopBell: () => {
      tone(1318, 1340, 0.22, 'sine', 0.13);
      setTimeout(() => tone(1760, 1780, 0.28, 'sine', 0.12), 110);
    },
    hit: () => tone(150, 65, 0.14, 'sawtooth', 0.15),
    ui: () => tone(680, 920, 0.06, 'sine', 0.08),
    speakJP,
    playVoice,
    playItemVoice,
    playSequence,
    stopVoice,
    _voicePrio: () => (voiceChan && !voiceChan.done ? voiceChan.prio : null),
    _recordedVoiceUrl: recordedVoiceUrl,
    voiceGate,
    _japaneseTtsAvailable: japaneseTtsAvailable
  };
})();
