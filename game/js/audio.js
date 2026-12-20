(function () {
  let ctx = null;
  let enabled = true;
  let activeAudio = null;
  let sequenceToken = 0;

  function ensureCtx() {
    if (!enabled) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, endFreq, dur, type, vol) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    gain.gain.setValueAtTime(vol || 0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  function stopVoice() {
    sequenceToken++;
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

  function speakJP(text, onEnd) {
    if (!enabled || !text) {
      if (onEnd) onEnd();
      return;
    }
    if (!window.speechSynthesis) {
      if (onEnd) setTimeout(onEnd, 350);
      return;
    }
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'ja-JP';
      u.rate = 1.02;
      if (onEnd) {
        u.onend = onEnd;
        u.onerror = onEnd;
      }
      window.speechSynthesis.speak(u);
    } catch (e) {
      if (onEnd) onEnd();
    }
  }

  function playVoice(audioUrl, fallbackText, onEnd) {
    stopVoice();
    if (!enabled) {
      if (onEnd) onEnd();
      return;
    }
    if (!audioUrl) {
      speakJP(fallbackText, onEnd);
      return;
    }
    try {
      const a = new Audio(audioUrl);
      activeAudio = a;
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        if (activeAudio === a) activeAudio = null;
        if (onEnd) onEnd();
      };
      a.onended = finish;
      a.onerror = () => {
        if (activeAudio === a) activeAudio = null;
        if (!done) {
          done = true;
          speakJP(fallbackText, onEnd);
        }
      };
      const p = a.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          if (activeAudio === a) activeAudio = null;
          if (!done) {
            done = true;
            speakJP(fallbackText, onEnd);
          }
        });
      }
    } catch (e) {
      speakJP(fallbackText, onEnd);
    }
  }

  function playSequence(items, onStep, onDone) {
    stopVoice();
    if (!enabled || !Array.isArray(items) || !items.length) {
      if (onDone) onDone();
      return;
    }
    const myToken = ++sequenceToken;
    let idx = 0;

    function next() {
      if (myToken !== sequenceToken) return;
      if (idx >= items.length) {
        if (onStep) onStep(-1);
        if (onDone) onDone();
        return;
      }
      const curIdx = idx++;
      const item = items[curIdx];
      if (onStep) onStep(curIdx);

      const proceed = () => {
        if (myToken !== sequenceToken) return;
        setTimeout(next, 260);
      };

      if (item.audio) {
        try {
          const a = new Audio(item.audio);
          activeAudio = a;
          let handled = false;
          a.onended = () => { if (!handled) { handled = true; proceed(); } };
          a.onerror = () => {
            if (!handled) {
              handled = true;
              speakJP(item.text, proceed);
            }
          };
          const p = a.play();
          if (p && typeof p.catch === 'function') {
            p.catch(() => {
              if (!handled) {
                handled = true;
                speakJP(item.text, proceed);
              }
            });
          }
        } catch (e) {
          speakJP(item.text, proceed);
        }
      } else {
        speakJP(item.text, proceed);
      }
    }

    next();
  }

  // Item pickup/use voices: studio-recorded MP3s (Gemini TTS, Kore voice)
  // at assets/audio/item/{itemId}_{pickup|use}.mp3 — replaces the awkward
  // browser speechSynthesis reading on item pickup.
  let lastItemVoiceAt = 0;
  function playItemVoice(itemId, kind, fallbackText) {
    if (!enabled || !itemId) return;
    const now = Date.now();
    if (kind !== 'use' && now - lastItemVoiceAt < 900) return; // avoid spam on magnet loot
    lastItemVoiceAt = now;
    playVoice(`assets/audio/item/${itemId}_${kind || 'pickup'}.mp3`, fallbackText || null);
  }

  window.KotobaSound = {
    isEnabled: () => enabled,
    toggle: () => {
      enabled = !enabled;
      if (!enabled) stopVoice();
      return enabled;
    },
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
    stopVoice
  };
})();
