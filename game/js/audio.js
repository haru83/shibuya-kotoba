(function () {
  let ctx = null;
  let enabled = true;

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

  window.KotobaSound = {
    isEnabled: () => enabled,
    toggle: () => { enabled = !enabled; return enabled; },
    slash: () => tone(520, 140, 0.11, 'sawtooth', 0.13),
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
    hit: () => tone(150, 65, 0.14, 'sawtooth', 0.15),
    ui: () => tone(680, 920, 0.06, 'sine', 0.08),
    speakJP: (text) => {
      if (!enabled || !text || !window.speechSynthesis) return;
      try {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'ja-JP';
        u.rate = 1.05;
        window.speechSynthesis.speak(u);
      } catch (e) {}
    }
  };
})();
